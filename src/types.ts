export type UserRole = 'owner' | 'admin' | 'user' | 'capturista' | 'consulta' | 'empleado';

export type ModuleId = 'dashboard' | 'empleados' | 'asistencia' | 'nomina' | 'reportes' | 'auditoria';

export type Permission =
  | 'dashboard:view'
  | 'employees:read'
  | 'employees:write'
  | 'attendance:read'
  | 'attendance:write'
  | 'payroll:read'
  | 'payroll:write'
  | 'reports:read'
  | 'reports:write'
  | 'audit:read'
  | 'users:read'
  | 'users:write'
  | 'tenant:manage'
  | 'billing:manage';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  plan: 'local' | 'starter' | 'pro';
  status: 'active' | 'paused';
  created_at: Date;
}

export type AuditAction = 'create' | 'update' | 'delete' | 'import' | 'export' | 'login' | 'logout' | 'cleanup';
export type AuditEntity = 'empleado' | 'asistencia' | 'nomina' | 'tenant' | 'session' | 'reporte' | 'estado_asistencia';

export interface AuditLog {
  id: string;
  tenant_id: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  action: AuditAction;
  entity: AuditEntity;
  entity_id?: string;
  summary: string;
  before?: unknown;
  after?: unknown;
  created_at: Date;
}

export interface Empleado {
  id: string;
  tenant_id?: string;
  nombre: string;
  email: string;
  rol: UserRole;
  tipo_pago: 'hora' | 'fijo';
  salario_hora: number;
  activo: boolean;
  created_at: Date;
  uid?: string;
  dia_pago?: 'viernes' | 'sabado' | 'lunes';
  tipo_contrato?: 'permanente' | 'eventual'; // nuevo
  puesto?: string;
  codigo_empleado?: string;
  deleted_at?: Date | null;
  deleted_by?: string;
}


export type TipoDia = string;

export interface AttendanceStatus {
  id: string;
  key: string;
  label: string;
  color: 'green' | 'red' | 'blue' | 'amber' | 'violet' | 'slate' | 'zinc' | 'cyan';
  requires_time: boolean;
  counts_as_absence: boolean;
  default_payable_hours: number;
  allows_manual_hours: boolean;
  active: boolean;
  created_at: Date;
}

export interface Asistencia {
  id: string;
  tenant_id?: string;
  empleado_id: string;
  fecha: string; // YYYY-MM-DD
  entrada: string | null;
  salida: string | null;
  tipo_dia: TipoDia;
  attendance_status_id?: string;
  horas_manual?: number | string | null;
  total_horas: number;
  notas?: string;
  semana?: string;
  deleted_at?: Date | null;
  deleted_by?: string;
}

export interface Nomina {
  id: string;
  tenant_id?: string;
  empleado_id: string;
  semana: string; // "2026-W15"
  horas: number;
  pago_total: number;
  created_at: Date;
  dias_extra?: number;
  monto_extra?: number;
  concepto_extra?: string;
  descuento?: number;
  concepto_descuento?: string;
  ajustes_extra?: PayrollAdjustment[];
  ajustes_descuento?: PayrollAdjustment[];
  notas?: string;
  deleted_at?: Date | null;
  deleted_by?: string;
}

export interface PayrollAdjustment {
  id: string;
  concepto: string;
  monto: number;
}
