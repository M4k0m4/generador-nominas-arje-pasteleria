import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { Asistencia, AttendanceStatus, TipoDia } from '../types';

dayjs.extend(customParseFormat);

export type PayCycle = 'sabado' | 'viernes';

export const DEFAULT_ATTENDANCE_STATUSES: AttendanceStatus[] = [
  {
    id: 'status_trabajado',
    key: 'trabajado',
    label: 'Trabajado',
    color: 'green',
    requires_time: true,
    counts_as_absence: false,
    default_payable_hours: 0,
    allows_manual_hours: true,
    active: true,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 'status_falta',
    key: 'falta',
    label: 'Falta',
    color: 'red',
    requires_time: false,
    counts_as_absence: true,
    default_payable_hours: 0,
    allows_manual_hours: false,
    active: true,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 'status_descanso',
    key: 'descanso',
    label: 'Descanso',
    color: 'blue',
    requires_time: false,
    counts_as_absence: false,
    default_payable_hours: 8,
    allows_manual_hours: false,
    active: true,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 'status_vacaciones',
    key: 'vacaciones',
    label: 'Vacaciones',
    color: 'amber',
    requires_time: false,
    counts_as_absence: false,
    default_payable_hours: 8,
    allows_manual_hours: false,
    active: true,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 'status_suspendido',
    key: 'suspendido',
    label: 'Suspendido',
    color: 'zinc',
    requires_time: false,
    counts_as_absence: true,
    default_payable_hours: 0,
    allows_manual_hours: false,
    active: true,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 'status_permiso_con_goce',
    key: 'permiso_con_goce',
    label: 'Permiso con goce',
    color: 'violet',
    requires_time: false,
    counts_as_absence: false,
    default_payable_hours: 8,
    allows_manual_hours: false,
    active: true,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 'status_permiso_sin_goce',
    key: 'permiso_sin_goce',
    label: 'Permiso sin goce',
    color: 'slate',
    requires_time: false,
    counts_as_absence: true,
    default_payable_hours: 0,
    allows_manual_hours: false,
    active: true,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 'status_incapacidad',
    key: 'incapacidad',
    label: 'Incapacidad',
    color: 'cyan',
    requires_time: false,
    counts_as_absence: false,
    default_payable_hours: 0,
    allows_manual_hours: true,
    active: true,
    created_at: new Date('2026-01-01T00:00:00.000Z'),
  },
];

export const normalizeStatusKey = (value: unknown) =>
  String(value ?? '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

export const getAttendanceStatuses = (statuses: AttendanceStatus[] = DEFAULT_ATTENDANCE_STATUSES) => statuses;

export const getAttendanceStatusByKey = (
  key: unknown,
  statuses: AttendanceStatus[] = DEFAULT_ATTENDANCE_STATUSES
) => {
  const normalized = normalizeStatusKey(key || 'falta');
  return (
    statuses.find((status) => normalizeStatusKey(status.key) === normalized) ||
    statuses.find((status) => normalizeStatusKey(status.label) === normalized) ||
    DEFAULT_ATTENDANCE_STATUSES.find((status) => status.key === normalized) ||
    DEFAULT_ATTENDANCE_STATUSES.find((status) => status.key === 'falta')!
  );
};

type AttendanceLike = Partial<Asistencia> & {
  tipo_dia?: TipoDia;
  attendance_status_id?: string;
  fecha?: string;
  entrada?: unknown;
  salida?: unknown;
  horas_manual?: unknown;
  total_horas?: unknown;
};

const roundHours = (value: number) => Number(value.toFixed(2));

export const parseNumericHours = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().replace(',', '.');
    if (!normalized) return null;

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

export const normalizeTimeValue = (value: unknown): string | null => {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;

    if (/^\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
      return trimmed.slice(0, 5);
    }

    const parsed = dayjs(trimmed);
    return parsed.isValid() ? parsed.format('HH:mm') : null;
  }

  if (value instanceof Date) {
    const parsed = dayjs(value);
    return parsed.isValid() ? parsed.format('HH:mm') : null;
  }

  return null;
};

const getWorkedHoursFromTimes = (fecha: string | undefined, entrada: unknown, salida: unknown): number => {
  if (!fecha) return 0;

  const entradaNorm = normalizeTimeValue(entrada);
  const salidaNorm = normalizeTimeValue(salida);

  if (!entradaNorm || !salidaNorm) {
    return 0;
  }

  const start = dayjs(`${fecha} ${entradaNorm}`, 'YYYY-MM-DD HH:mm', true);
  let end = dayjs(`${fecha} ${salidaNorm}`, 'YYYY-MM-DD HH:mm', true);

  if (!start.isValid() || !end.isValid()) {
    return 0;
  }

  if (end.isBefore(start)) {
    end = end.add(1, 'day');
  }

  return roundHours(Math.max(0, end.diff(start, 'hour', true)));
};

export const calculatePayableHours = (
  asistencia: AttendanceLike,
  status = getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia)
): number => {
  if (!status.requires_time) {
    return Math.max(0, roundHours(status.default_payable_hours || 0));
  }

  const manualHours = status.allows_manual_hours ? parseNumericHours(asistencia.horas_manual) : null;
  if (manualHours !== null) {
    return Math.max(0, roundHours(manualHours));
  }

  return getWorkedHoursFromTimes(asistencia.fecha, asistencia.entrada, asistencia.salida);
};

export const getAttendancePayableHours = (
  asistencia: AttendanceLike,
  statuses: AttendanceStatus[] = DEFAULT_ATTENDANCE_STATUSES
): number => calculatePayableHours(asistencia, getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia, statuses));

export const normalizeAttendanceRecord = <T extends AttendanceLike>(
  asistencia: T,
  statuses: AttendanceStatus[] = DEFAULT_ATTENDANCE_STATUSES
): T & {
  entrada: string | null;
  salida: string | null;
  horas_manual?: number | null;
  total_horas: number;
  tipo_dia: string;
  attendance_status_id: string;
} => {
  const status = getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia, statuses);
  const entrada = normalizeTimeValue(asistencia.entrada);
  const salida = normalizeTimeValue(asistencia.salida);
  const parsedManualHours = parseNumericHours(asistencia.horas_manual);
  const storedTotal = Math.max(0, parseNumericHours(asistencia.total_horas) ?? 0);

  const shouldPromoteLegacyTotal =
    status.requires_time &&
    status.allows_manual_hours &&
    parsedManualHours === null &&
    !entrada &&
    !salida &&
    storedTotal > 0;

  const horas_manual = shouldPromoteLegacyTotal ? storedTotal : parsedManualHours;
  const total_horas = calculatePayableHours({
    ...asistencia,
    entrada,
    salida,
    horas_manual,
    tipo_dia: status.key,
    attendance_status_id: status.key,
  }, status);

  return {
    ...asistencia,
    entrada,
    salida,
    horas_manual,
    total_horas,
    tipo_dia: status.key,
    attendance_status_id: status.key,
  };
};

export const getStartOfPayCycle = (date: dayjs.Dayjs, cycle: PayCycle) => {
  let cursor = date.startOf('day');

  if (cycle === 'viernes') {
    while (cursor.day() !== 6) {
      cursor = cursor.subtract(1, 'day');
    }
    return cursor;
  }

  return cursor.startOf('week');
};

export const getWeekTagFromDate = (date: dayjs.Dayjs) => date.format('YYYY-[W]WW');

export const buildMonthlySummary = (
  month: string,
  empleados: Array<{ id: string; activo?: boolean }>,
  asistencias: Asistencia[],
  nominas: Array<{ created_at: Date; pago_total?: number }>,
  statuses: AttendanceStatus[] = DEFAULT_ATTENDANCE_STATUSES
) => {
  const monthAttendances = asistencias
    .map((asistencia) => normalizeAttendanceRecord(asistencia, statuses))
    .filter((asistencia) => dayjs(asistencia.fecha).format('YYYY-MM') === month);
  const monthPayrolls = nominas.filter((nomina) => dayjs(nomina.created_at).format('YYYY-MM') === month);
  const employeesWithAttendance = new Set(monthAttendances.map((asistencia) => asistencia.empleado_id));
  const statusCounts = statuses.reduce<Record<string, number>>((acc, status) => {
    acc[status.key] = 0;
    return acc;
  }, {});

  let payableHours = 0;
  let absenceDays = 0;
  let workedDays = 0;
  let restDays = 0;
  let vacationOrSuspendedDays = 0;

  monthAttendances.forEach((asistencia) => {
    const status = getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia, statuses);
    statusCounts[status.key] = (statusCounts[status.key] || 0) + 1;
    payableHours += getAttendancePayableHours(asistencia, statuses);
    if (status.key === 'trabajado') workedDays += 1;
    if (status.key === 'descanso') restDays += 1;
    if (status.key === 'vacaciones' || status.key === 'suspendido') vacationOrSuspendedDays += 1;
    if (status.counts_as_absence) absenceDays += 1;
  });

  return {
    month,
    activeEmployees: empleados.filter((empleado) => empleado.activo).length,
    employeesWithAttendance: employeesWithAttendance.size,
    attendanceRecords: monthAttendances.length,
    payableHours: roundHours(payableHours),
    workedDays,
    restDays,
    absenceDays,
    vacationOrSuspendedDays,
    payrollCount: monthPayrolls.length,
    payrollTotal: monthPayrolls.reduce((total, nomina) => total + (nomina.pago_total || 0), 0),
    statusCounts,
  };
};
