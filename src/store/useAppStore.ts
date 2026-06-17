import { create } from 'zustand';
import { LocalStorageService } from '../lib/localStorage';
import { AuditLog, Empleado, Asistencia, AttendanceStatus, ModuleId, Nomina, Permission, Tenant, UserRole } from '../types';
import { DEFAULT_ATTENDANCE_STATUSES, normalizeAttendanceRecord, normalizeStatusKey } from '../lib/attendance';
import { can } from '../lib/permissions';
import { DEFAULT_TENANT, useAuthStore } from './useAuthStore';

// Storage keys
const STORAGE_KEYS = {
  EMPLEADOS: 'arje_empleados',
  ASISTENCIAS: 'arje_asistencias',
  NOMINAS: 'arje_nominas',
  AUDIT_LOGS: 'arje_audit_logs',
  ATTENDANCE_STATUSES: 'arje_attendance_statuses',
};

const TENANTS_KEY = 'arje_tenants';

const getTenantStorageKey = (tenantId: string, key: string) => `${tenantId}_${key}`;

// Generate unique IDs for new records
const generateId = (prefix: string): string => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

const getActor = () => {
  const { empleado, user } = useAuthStore.getState();

  return {
    actor_id: empleado?.id || user?.username || 'system',
    actor_name: empleado?.nombre || user?.nombre || 'Sistema',
    actor_role: normalizeStoredRole(empleado?.rol || user?.role || 'owner'),
  };
};

const normalizeStoredRole = (role: unknown): UserRole => {
  const normalized = String(role ?? '').trim().toLowerCase();
  if (normalized === 'owner' || normalized === 'dueño' || normalized === 'dueno') return 'owner';
  if (normalized === 'admin' || normalized === 'administrador') return 'admin';
  if (normalized === 'capturista') return 'capturista';
  if (normalized === 'consulta' || normalized === 'viewer' || normalized === 'solo lectura') return 'consulta';
  if (normalized === 'empleado') return 'empleado';
  if (normalized === 'usuario') return 'user';
  return 'user';
};

interface AppState {
  // Platform State
  tenants: Tenant[];
  activeTenant: Tenant;
  auditLogs: AuditLog[];
  attendanceStatuses: AttendanceStatus[];
  setActiveTenant: (tenantId: string) => void;
  hasPermission: (permission: Permission) => boolean;

  // UI State
  currentModule: ModuleId;
  setCurrentModule: (module: ModuleId) => void;
  isSidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;

  // Data State
  empleados: Empleado[];
  asistencias: Asistencia[];
  nominas: Nomina[];

  // Settings - Attendance Statuses
  updateAttendanceStatus: (key: string, data: Partial<AttendanceStatus>) => void;
  addAttendanceStatus: (status: Omit<AttendanceStatus, 'id' | 'created_at'>) => void;

  // Data Operations - Empleados
  addEmpleado: (empleado: Omit<Empleado, 'id' | 'created_at'>) => void;
  updateEmpleado: (id: string, data: Partial<Empleado>) => void;
  deleteEmpleado: (id: string) => void;
  importEmpleados: (
    empleados: Array<Omit<Empleado, 'id' | 'created_at'>>
  ) => { created: number; updated: number };

  // Data Operations - Asistencias
  addAsistencia: (asistencia: Omit<Asistencia, 'id'>) => void;
  updateAsistencia: (id: string, data: Partial<Asistencia>) => void;
  deleteAsistencia: (id: string) => void;
  deleteAttendanceByMonth: (month: string) => number;
  importAsistencias: (
    asistencias: Array<Omit<Asistencia, 'id'>>
  ) => { created: number; updated: number };

  // Data Operations - Nominas
  addNomina: (nomina: Omit<Nomina, 'id' | 'created_at'>) => void;
  updateNomina: (id: string, data: Partial<Nomina>) => void;
  deleteNomina: (id: string) => void;

  // Audit
  addAuditLog: (entry: Omit<AuditLog, 'id' | 'tenant_id' | 'created_at' | 'actor_id' | 'actor_name' | 'actor_role'>) => void;

  // Persistence
  loadFromStorage: () => void;
  saveToStorage: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  // Platform State
  tenants: [DEFAULT_TENANT],
  activeTenant: DEFAULT_TENANT,
  auditLogs: [],
  attendanceStatuses: DEFAULT_ATTENDANCE_STATUSES,
  setActiveTenant: (tenantId) => {
    const tenants = LocalStorageService.get<Tenant[]>(TENANTS_KEY, [DEFAULT_TENANT]);
    const activeTenant = tenants.find((tenant) => tenant.id === tenantId) || DEFAULT_TENANT;
    set({ tenants, activeTenant });
    get().loadFromStorage();
  },
  hasPermission: (permission) => {
    const { empleado } = useAuthStore.getState();
    return can(normalizeStoredRole(empleado?.rol), permission);
  },

  // UI State
  currentModule: 'dashboard',
  setCurrentModule: (module) => set({ currentModule: module }),
  isSidebarOpen: false,
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),

  // Data State
  empleados: [],
  asistencias: [],
  nominas: [],

  updateAttendanceStatus: (key, data) => {
    if (!get().hasPermission('reports:write')) {
      throw new Error('No tienes permiso para editar estados de asistencia');
    }

    const normalizedKey = normalizeStatusKey(key);
    const before = get().attendanceStatuses.find((status) => status.key === normalizedKey);

    set((state) => ({
      attendanceStatuses: state.attendanceStatuses.map((status) =>
        status.key === normalizedKey
          ? {
              ...status,
              ...data,
              key: status.key,
              id: status.id,
              default_payable_hours: Math.max(0, Number(data.default_payable_hours ?? status.default_payable_hours) || 0),
            }
          : status
      ),
    }));

    get().saveToStorage();
    const after = get().attendanceStatuses.find((status) => status.key === normalizedKey);
    get().addAuditLog({
      action: 'update',
      entity: 'estado_asistencia',
      entity_id: normalizedKey,
      summary: `Actualizó estado de asistencia ${after?.label || before?.label || normalizedKey}`,
      before,
      after,
    });
  },

  addAttendanceStatus: (status) => {
    if (!get().hasPermission('reports:write')) {
      throw new Error('No tienes permiso para crear estados de asistencia');
    }

    const key = normalizeStatusKey(status.key || status.label);
    if (!key) {
      throw new Error('La clave del estado es requerida');
    }

    if (get().attendanceStatuses.some((current) => current.key === key)) {
      throw new Error('Ya existe un estado con esa clave');
    }

    const newStatus: AttendanceStatus = {
      ...status,
      key,
      id: generateId('status'),
      default_payable_hours: Math.max(0, Number(status.default_payable_hours) || 0),
      created_at: new Date(),
    };

    set((state) => ({
      attendanceStatuses: [...state.attendanceStatuses, newStatus],
    }));

    get().saveToStorage();
    get().addAuditLog({
      action: 'create',
      entity: 'estado_asistencia',
      entity_id: newStatus.key,
      summary: `Creó estado de asistencia ${newStatus.label}`,
      after: newStatus,
    });
  },

  // Empleados Operations
  addEmpleado: (empleado) => {
    if (!get().hasPermission('employees:write')) {
      throw new Error('No tienes permiso para crear empleados');
    }

    const newEmpleado: Empleado = {
      ...empleado,
      id: generateId('emp'),
      tenant_id: get().activeTenant.id,
      created_at: new Date(),
    };

    set((state) => ({
      empleados: [...state.empleados, newEmpleado],
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    get().addAuditLog({
      action: 'create',
      entity: 'empleado',
      entity_id: newEmpleado.id,
      summary: `Creó el empleado ${newEmpleado.nombre}`,
      after: newEmpleado,
    });
  },

  updateEmpleado: (id, data) => {
    if (!get().hasPermission('employees:write')) {
      throw new Error('No tienes permiso para editar empleados');
    }

    const before = get().empleados.find((emp) => emp.id === id);

    set((state) => ({
      empleados: state.empleados.map((emp) =>
        emp.id === id ? { ...emp, ...data } : emp
      ),
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    const after = get().empleados.find((emp) => emp.id === id);
    get().addAuditLog({
      action: 'update',
      entity: 'empleado',
      entity_id: id,
      summary: `Actualizó el empleado ${after?.nombre || before?.nombre || id}`,
      before,
      after,
    });
  },

  deleteEmpleado: (id) => {
    if (!get().hasPermission('employees:write')) {
      throw new Error('No tienes permiso para eliminar empleados');
    }

    const before = get().empleados.find((emp) => emp.id === id);
    set((state) => ({
      empleados: state.empleados.filter((emp) => emp.id !== id),
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    get().addAuditLog({
      action: 'delete',
      entity: 'empleado',
      entity_id: id,
      summary: `Eliminó el empleado ${before?.nombre || id}`,
      before,
    });
  },

  importEmpleados: (empleados) => {
    if (!get().hasPermission('employees:write')) {
      throw new Error('No tienes permiso para importar empleados');
    }

    const normalizeKey = (value?: string) => value?.trim().toLowerCase() || '';
    const normalizeEmailKey = (value?: string) => {
      const normalized = normalizeKey(value);
      return ['na', 'n/a', 'sin correo', 'none', 'null', '-'].includes(normalized) ? '' : normalized;
    };
    let created = 0;
    let updated = 0;

    set((state) => {
      const nextEmpleados = [...state.empleados];
      const existingByCode = new Map<string, string>();
      const existingByEmail = new Map<string, string>();

      nextEmpleados.forEach((empleado) => {
        const codigo = normalizeKey(empleado.codigo_empleado);
        const email = normalizeEmailKey(empleado.email);

        if (codigo) {
          existingByCode.set(codigo, empleado.id);
        }

        if (email) {
          existingByEmail.set(email, empleado.id);
        }
      });

      empleados.forEach((empleado) => {
        const codigo = normalizeKey(empleado.codigo_empleado);
        const email = normalizeEmailKey(empleado.email);
        const existingId = (codigo && existingByCode.get(codigo)) || (email && existingByEmail.get(email));
        const existingIndex = existingId
          ? nextEmpleados.findIndex((current) => current.id === existingId)
          : -1;

        if (existingIndex >= 0) {
          nextEmpleados[existingIndex] = {
            ...nextEmpleados[existingIndex],
            ...empleado,
          };
          updated += 1;
          return;
        }

        nextEmpleados.push({
          ...empleado,
          id: generateId('emp'),
          tenant_id: get().activeTenant.id,
          created_at: new Date(),
        });

        const createdEmpleado = nextEmpleados[nextEmpleados.length - 1];
        if (codigo) {
          existingByCode.set(codigo, createdEmpleado.id);
        }
        if (email) {
          existingByEmail.set(email, createdEmpleado.id);
        }

        created += 1;
      });

      return { empleados: nextEmpleados };
    });

    get().saveToStorage();
    get().addAuditLog({
      action: 'import',
      entity: 'empleado',
      summary: `Importó empleados: ${created} creados, ${updated} actualizados`,
      after: { created, updated },
    });
    return { created, updated };
  },

  // Asistencias Operations
  addAsistencia: (asistencia) => {
    if (!get().hasPermission('attendance:write')) {
      throw new Error('No tienes permiso para crear asistencias');
    }

    const newAsistencia: Asistencia = {
      ...normalizeAttendanceRecord(asistencia, get().attendanceStatuses),
      id: generateId('ast'),
      tenant_id: get().activeTenant.id,
    };

    set((state) => ({
      asistencias: [...state.asistencias, newAsistencia],
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    get().addAuditLog({
      action: 'create',
      entity: 'asistencia',
      entity_id: newAsistencia.id,
      summary: `Creó asistencia del ${newAsistencia.fecha}`,
      after: newAsistencia,
    });
  },

  updateAsistencia: (id, data) => {
    if (!get().hasPermission('attendance:write')) {
      throw new Error('No tienes permiso para editar asistencias');
    }

    const before = get().asistencias.find((ast) => ast.id === id);

    set((state) => ({
      asistencias: state.asistencias.map((ast) =>
        ast.id === id ? normalizeAttendanceRecord({ ...ast, ...data }, get().attendanceStatuses) : ast
      ),
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    const after = get().asistencias.find((ast) => ast.id === id);
    get().addAuditLog({
      action: 'update',
      entity: 'asistencia',
      entity_id: id,
      summary: `Actualizó asistencia del ${after?.fecha || before?.fecha || id}`,
      before,
      after,
    });
  },

  deleteAsistencia: (id) => {
    if (!get().hasPermission('attendance:write')) {
      throw new Error('No tienes permiso para eliminar asistencias');
    }

    const before = get().asistencias.find((ast) => ast.id === id);
    set((state) => ({
      asistencias: state.asistencias.filter((ast) => ast.id !== id),
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    get().addAuditLog({
      action: 'delete',
      entity: 'asistencia',
      entity_id: id,
      summary: `Eliminó asistencia del ${before?.fecha || id}`,
      before,
    });
  },

  deleteAttendanceByMonth: (month) => {
    if (!get().hasPermission('reports:write')) {
      throw new Error('No tienes permiso para limpiar asistencias');
    }

    const before = get().asistencias.filter((asistencia) => asistencia.fecha.startsWith(month));
    set((state) => ({
      asistencias: state.asistencias.filter((asistencia) => !asistencia.fecha.startsWith(month)),
    }));

    get().saveToStorage();
    get().addAuditLog({
      action: 'cleanup',
      entity: 'asistencia',
      summary: `Limpió ${before.length} asistencias del mes ${month}`,
      before: { month, deleted: before.length },
    });
    return before.length;
  },

  importAsistencias: (asistenciasToImport) => {
    if (!get().hasPermission('attendance:write')) {
      throw new Error('No tienes permiso para importar asistencias');
    }

    let created = 0;
    let updated = 0;

    set((state) => {
      const nextAsistencias = [...state.asistencias];
      const existingByEmployeeAndDate = new Map<string, number>();

      nextAsistencias.forEach((asistencia, index) => {
        existingByEmployeeAndDate.set(
          `${asistencia.empleado_id}__${asistencia.fecha}`,
          index
        );
      });

      asistenciasToImport.forEach((asistencia) => {
        const normalized = normalizeAttendanceRecord(asistencia, get().attendanceStatuses);
        const key = `${normalized.empleado_id}__${normalized.fecha}`;
        const existingIndex = existingByEmployeeAndDate.get(key);

        if (existingIndex !== undefined) {
          nextAsistencias[existingIndex] = {
            ...nextAsistencias[existingIndex],
            ...normalized,
          };
          updated += 1;
          return;
        }

        nextAsistencias.push({
          ...normalized,
          id: generateId('ast'),
          tenant_id: get().activeTenant.id,
        });
        existingByEmployeeAndDate.set(key, nextAsistencias.length - 1);
        created += 1;
      });

      return { asistencias: nextAsistencias };
    });

    get().saveToStorage();
    get().addAuditLog({
      action: 'import',
      entity: 'asistencia',
      summary: `Importó asistencias: ${created} creadas, ${updated} actualizadas`,
      after: { created, updated },
    });
    return { created, updated };
  },

  // Nominas Operations
  addNomina: (nomina) => {
    if (!get().hasPermission('payroll:write')) {
      throw new Error('No tienes permiso para guardar nómina');
    }

    const newNomina: Nomina = {
      ...nomina,
      id: generateId('nom'),
      tenant_id: get().activeTenant.id,
      created_at: new Date(),
    };

    set((state) => ({
      nominas: [...state.nominas, newNomina],
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    get().addAuditLog({
      action: 'create',
      entity: 'nomina',
      entity_id: newNomina.id,
      summary: `Guardó nómina ${newNomina.semana}`,
      after: newNomina,
    });
  },

  updateNomina: (id, data) => {
    if (!get().hasPermission('payroll:write')) {
      throw new Error('No tienes permiso para editar nómina');
    }

    const before = get().nominas.find((nom) => nom.id === id);

    set((state) => ({
      nominas: state.nominas.map((nom) =>
        nom.id === id ? { ...nom, ...data } : nom
      ),
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    const after = get().nominas.find((nom) => nom.id === id);
    get().addAuditLog({
      action: 'update',
      entity: 'nomina',
      entity_id: id,
      summary: `Actualizó nómina ${after?.semana || before?.semana || id}`,
      before,
      after,
    });
  },

  deleteNomina: (id) => {
    if (!get().hasPermission('payroll:write')) {
      throw new Error('No tienes permiso para eliminar nómina');
    }

    const before = get().nominas.find((nom) => nom.id === id);
    set((state) => ({
      nominas: state.nominas.filter((nom) => nom.id !== id),
    }));

    // Persist for the current browser session only
    get().saveToStorage();
    get().addAuditLog({
      action: 'delete',
      entity: 'nomina',
      entity_id: id,
      summary: `Eliminó nómina ${before?.semana || id}`,
      before,
    });
  },

  addAuditLog: (entry) => {
    const actor = getActor();
    const auditLog: AuditLog = {
      ...entry,
      ...actor,
      id: generateId('aud'),
      tenant_id: get().activeTenant.id,
      created_at: new Date(),
    };

    set((state) => ({
      auditLogs: [auditLog, ...state.auditLogs].slice(0, 1000),
    }));

    get().saveToStorage();
  },

  // Persistence Methods
  loadFromStorage: () => {
    try {
      const tenantId = get().activeTenant.id;
      const storedStatuses = LocalStorageService.get<AttendanceStatus[]>(
        getTenantStorageKey(tenantId, STORAGE_KEYS.ATTENDANCE_STATUSES),
        DEFAULT_ATTENDANCE_STATUSES
      );
      const statusKeys = new Set(storedStatuses.map((status) => status.key));
      const attendanceStatuses = [
        ...storedStatuses,
        ...DEFAULT_ATTENDANCE_STATUSES.filter((status) => !statusKeys.has(status.key)),
      ];
      const empleados = LocalStorageService.get<Empleado[]>(
        getTenantStorageKey(tenantId, STORAGE_KEYS.EMPLEADOS),
        LocalStorageService.get<Empleado[]>(STORAGE_KEYS.EMPLEADOS, [])
      ).map((empleado) => ({
        ...empleado,
        rol: normalizeStoredRole(empleado.rol),
        tenant_id: empleado.tenant_id || tenantId,
      }));
      const asistencias = LocalStorageService.get<Asistencia[]>(
        getTenantStorageKey(tenantId, STORAGE_KEYS.ASISTENCIAS),
        LocalStorageService.get<Asistencia[]>(STORAGE_KEYS.ASISTENCIAS, [])
      ).map((asistencia) => normalizeAttendanceRecord({ ...asistencia, tenant_id: asistencia.tenant_id || tenantId }, attendanceStatuses));
      const nominas = LocalStorageService.get<Nomina[]>(
        getTenantStorageKey(tenantId, STORAGE_KEYS.NOMINAS),
        LocalStorageService.get<Nomina[]>(STORAGE_KEYS.NOMINAS, [])
      ).map((nomina) => ({ ...nomina, tenant_id: nomina.tenant_id || tenantId }));
      const auditLogs = LocalStorageService.get<AuditLog[]>(
        getTenantStorageKey(tenantId, STORAGE_KEYS.AUDIT_LOGS),
        []
      );

      set({ empleados, asistencias, nominas, auditLogs, attendanceStatuses });

      console.log('Data loaded from session storage:', {
        tenantId,
        empleados: empleados.length,
        asistencias: asistencias.length,
        nominas: nominas.length,
        auditLogs: auditLogs.length,
        attendanceStatuses: attendanceStatuses.length,
      });
    } catch (error) {
      console.error('Error loading data from session storage:', error);
    }
  },

  saveToStorage: () => {
    try {
      const state = get();
      const tenantId = state.activeTenant.id;

      LocalStorageService.setMany([
        [TENANTS_KEY, state.tenants],
        [getTenantStorageKey(tenantId, STORAGE_KEYS.EMPLEADOS), state.empleados],
        [getTenantStorageKey(tenantId, STORAGE_KEYS.ASISTENCIAS), state.asistencias],
        [getTenantStorageKey(tenantId, STORAGE_KEYS.NOMINAS), state.nominas],
        [getTenantStorageKey(tenantId, STORAGE_KEYS.AUDIT_LOGS), state.auditLogs],
        [getTenantStorageKey(tenantId, STORAGE_KEYS.ATTENDANCE_STATUSES), state.attendanceStatuses],
      ]);
    } catch (error) {
      console.error('Error saving data to session storage:', error);
      throw error;
    }
  },
}));
