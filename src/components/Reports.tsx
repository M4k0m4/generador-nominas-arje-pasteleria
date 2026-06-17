import React, { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  FileUp,
  Info,
  Plus,
  Save,
  Settings,
  Table as TableIcon,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import { AttendanceStatus, Asistencia } from '../types';
import {
  buildMonthlySummary,
  getAttendanceStatusByKey,
  normalizeAttendanceRecord,
  normalizeStatusKey,
  normalizeTimeValue,
  parseNumericHours,
} from '../lib/attendance';
import { requestExportFileName } from '../lib/export';
import { getGuardMessage, startGuardedAction } from '../lib/requestGuard';
import { formatCurrency } from '../lib/calculations';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { cn } from '../lib/utils';

type ImportRow = Record<string, string | number | boolean | null | undefined>;

const BACKUP_FORMAT_VERSION = 'arje-monthly-backup-v1';

const statusTone: Record<AttendanceStatus['color'], string> = {
  green: 'bg-green-100 text-green-700 border-green-200',
  red: 'bg-red-100 text-red-700 border-red-200',
  blue: 'bg-blue-100 text-blue-700 border-blue-200',
  amber: 'bg-amber-100 text-amber-700 border-amber-200',
  violet: 'bg-violet-100 text-violet-700 border-violet-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  zinc: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  cyan: 'bg-cyan-100 text-cyan-700 border-cyan-200',
};

const colorOptions: AttendanceStatus['color'][] = ['green', 'red', 'blue', 'amber', 'violet', 'slate', 'zinc', 'cyan'];

const getCellValue = (row: ImportRow, aliases: string[]) => {
  const normalizedEntries = Object.entries(row).map(([key, value]) => [
    normalizeStatusKey(key),
    value,
  ] as const);

  for (const alias of aliases) {
    const match = normalizedEntries.find(([key]) => key === normalizeStatusKey(alias));
    if (match) return match[1];
  }

  return undefined;
};

const normalizeString = (value: unknown) => String(value ?? '').trim();

const normalizeImportDate = (value: unknown): string | null => {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    return parsed ? dayjs(new Date(parsed.y, parsed.m - 1, parsed.d)).format('YYYY-MM-DD') : null;
  }

  const raw = normalizeString(value);
  if (!raw) return null;

  const formats = ['YYYY-MM-DD', 'DD/MM/YYYY', 'D/M/YYYY', 'DD-MM-YYYY', 'D-M-YYYY', 'MM/DD/YYYY'];
  for (const format of formats) {
    const parsed = dayjs(raw, format, true);
    if (parsed.isValid()) return parsed.format('YYYY-MM-DD');
  }

  const fallback = dayjs(raw);
  return fallback.isValid() ? fallback.format('YYYY-MM-DD') : null;
};

const getPayrollWeekSortValue = (week: string) => {
  const [startDate] = week.split(' - ');
  const parsed = dayjs(startDate, 'DD/MM/YYYY', true);
  return parsed.isValid() ? parsed.valueOf() : week;
};

export function Reports() {
  const {
    activeTenant,
    empleados,
    asistencias,
    nominas,
    auditLogs,
    attendanceStatuses,
    updateAttendanceStatus,
    addAttendanceStatus,
    importAsistencias,
    deleteAttendanceByMonth,
    addAuditLog,
  } = useAppStore();

  const [selectedMonth, setSelectedMonth] = useState(dayjs().format('YYYY-MM'));
  const [hasMonthlyBackup, setHasMonthlyBackup] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [newStatusLabel, setNewStatusLabel] = useState('');
  const [newStatusHours, setNewStatusHours] = useState('0');
  const [newStatusColor, setNewStatusColor] = useState<AttendanceStatus['color']>('slate');

  const monthlySummary = useMemo(
    () => buildMonthlySummary(selectedMonth, empleados, asistencias, nominas, attendanceStatuses),
    [asistencias, attendanceStatuses, empleados, nominas, selectedMonth]
  );

  const monthAttendances = useMemo(
    () =>
      asistencias
        .map((asistencia) => normalizeAttendanceRecord(asistencia, attendanceStatuses))
        .filter((asistencia) => asistencia.fecha.startsWith(selectedMonth)),
    [asistencias, attendanceStatuses, selectedMonth]
  );

  const monthPayrolls = useMemo(
    () => nominas.filter((nomina) => dayjs(nomina.created_at).format('YYYY-MM') === selectedMonth),
    [nominas, selectedMonth]
  );

  const employeeLookup = useMemo(() => {
    const byCode = new Map<string, string>();
    const byName = new Map<string, string>();

    empleados.forEach((empleado) => {
      if (empleado.codigo_empleado) byCode.set(normalizeStatusKey(empleado.codigo_empleado), empleado.id);
      if (empleado.nombre) byName.set(normalizeStatusKey(empleado.nombre), empleado.id);
    });

    return { byCode, byName };
  }, [empleados]);

  const resolveStatusKey = (value: unknown) => {
    const normalized = normalizeStatusKey(value);
    if (!normalized) return 'falta';
    const match = attendanceStatuses.find((status) => normalizeStatusKey(status.key) === normalized || normalizeStatusKey(status.label) === normalized);
    return match?.key || null;
  };

  const getEmployeeName = (id: string) => empleados.find((empleado) => empleado.id === id)?.nombre || id;

  const buildWorkbook = () => {
    const summaryRows = [
      { Metrica: 'Mes', Valor: selectedMonth },
      { Metrica: 'Tenant', Valor: activeTenant.name },
      { Metrica: 'Empleados activos', Valor: monthlySummary.activeEmployees },
      { Metrica: 'Empleados con asistencia', Valor: monthlySummary.employeesWithAttendance },
      { Metrica: 'Registros de asistencia', Valor: monthlySummary.attendanceRecords },
      { Metrica: 'Horas pagables', Valor: monthlySummary.payableHours },
      { Metrica: 'Dias trabajados', Valor: monthlySummary.workedDays },
      { Metrica: 'Descansos', Valor: monthlySummary.restDays },
      { Metrica: 'Ausencias', Valor: monthlySummary.absenceDays },
      { Metrica: 'Vacaciones/Suspendidos', Valor: monthlySummary.vacationOrSuspendedDays },
      { Metrica: 'Nominas guardadas', Valor: monthlySummary.payrollCount },
      { Metrica: 'Total pagado', Valor: monthlySummary.payrollTotal },
    ];

    const employeesRows = empleados.map((empleado) => ({
      ID: empleado.codigo_empleado || '',
      Nombre: empleado.nombre,
      Correo: empleado.email,
      Puesto: empleado.puesto || '',
      Rol: empleado.rol,
      SalarioHora: empleado.salario_hora,
      DiaPago: empleado.dia_pago || 'sabado',
      Activo: empleado.activo ? 'si' : 'no',
      InternalId: empleado.id,
    }));

    const statusRows = attendanceStatuses.map((status) => ({
      Clave: status.key,
      Nombre: status.label,
      Color: status.color,
      RequiereHorario: status.requires_time ? 'si' : 'no',
      CuentaAusencia: status.counts_as_absence ? 'si' : 'no',
      HorasPagables: status.default_payable_hours,
      PermiteHorasManuales: status.allows_manual_hours ? 'si' : 'no',
      Activo: status.active ? 'si' : 'no',
    }));

    const attendanceRows = monthAttendances.map((asistencia) => {
      const empleado = empleados.find((current) => current.id === asistencia.empleado_id);
      const status = getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia, attendanceStatuses);

      return {
        ID: empleado?.codigo_empleado || '',
        Nombre: empleado?.nombre || asistencia.empleado_id,
        Fecha: asistencia.fecha,
        Estado: status.key,
        EstadoNombre: status.label,
        Entrada: asistencia.entrada || '',
        Salida: asistencia.salida || '',
        'Horas Manuales': asistencia.horas_manual ?? '',
        TotalHoras: asistencia.total_horas,
        Notas: asistencia.notas || '',
        InternalId: asistencia.id,
      };
    });

    const payrollRows = monthPayrolls.map((nomina) => ({
      Empleado: getEmployeeName(nomina.empleado_id),
      EmpleadoId: nomina.empleado_id,
      Semana: nomina.semana,
      Horas: nomina.horas,
      PagoTotal: nomina.pago_total,
      DiasExtra: nomina.dias_extra || 0,
      MontoExtra: nomina.monto_extra || 0,
      ConceptoExtra: nomina.concepto_extra || '',
      AjustesExtra: nomina.ajustes_extra?.map((ajuste) => `${ajuste.concepto || 'Ajuste'}: ${ajuste.monto}`).join(' | ') || '',
      Descuento: nomina.descuento || 0,
      ConceptoDescuento: nomina.concepto_descuento || '',
      AjustesDescuento: nomina.ajustes_descuento?.map((ajuste) => `${ajuste.concepto || 'Descuento'}: ${ajuste.monto}`).join(' | ') || '',
      Creado: dayjs(nomina.created_at).format('YYYY-MM-DD HH:mm:ss'),
      InternalId: nomina.id,
    }));

    const auditRows = auditLogs
      .filter((log) => dayjs(log.created_at).format('YYYY-MM') === selectedMonth)
      .map((log) => ({
        Fecha: dayjs(log.created_at).format('YYYY-MM-DD HH:mm:ss'),
        Actor: log.actor_name,
        Rol: log.actor_role,
        Accion: log.action,
        Entidad: log.entity,
        EntidadId: log.entity_id || '',
        Resumen: log.summary,
      }));

    const manifestRows = [
      { Campo: 'format_version', Valor: BACKUP_FORMAT_VERSION },
      { Campo: 'tenant_id', Valor: activeTenant.id },
      { Campo: 'tenant_name', Valor: activeTenant.name },
      { Campo: 'month', Valor: selectedMonth },
      { Campo: 'exported_at', Valor: new Date().toISOString() },
      { Campo: 'employees_count', Valor: employeesRows.length },
      { Campo: 'statuses_count', Valor: statusRows.length },
      { Campo: 'attendance_count', Valor: attendanceRows.length },
      { Campo: 'payroll_count', Valor: payrollRows.length },
      { Campo: 'audit_count', Valor: auditRows.length },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summaryRows), 'Resumen');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(employeesRows), 'Empleados');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(statusRows), 'EstadosAsistencia');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(attendanceRows), 'Asistencias');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(payrollRows), 'Nominas');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(auditRows), 'Auditoria');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(manifestRows), 'Manifest');

    return workbook;
  };

  const exportMonthlyBackup = () => {
    const guard = startGuardedAction('reports:export-monthly-backup', { cooldownMs: 3000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    try {
    const fileName = requestExportFileName(`Backup-Mensual-ARJE-${selectedMonth}.xlsx`);
    if (!fileName) return;

      XLSX.writeFile(buildWorkbook(), fileName);
      setHasMonthlyBackup(true);
      addAuditLog({
        action: 'export',
        entity: 'reporte',
        summary: `Exportó backup mensual completo ${selectedMonth}`,
        after: {
          month: selectedMonth,
          attendance_count: monthAttendances.length,
          payroll_count: monthPayrolls.length,
          format_version: BACKUP_FORMAT_VERSION,
        },
      });
      toast.success('Backup mensual descargado');
    } catch (error) {
      console.error(error);
      toast.error('No se pudo generar el backup mensual');
    } finally {
      guard.finish();
    }
  };

  const generatePayrollExcel = () => {
    const guard = startGuardedAction('reports:export-payroll-excel', { cooldownMs: 3000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    try {
    const fileName = requestExportFileName(`Nomina-Estructurada-${selectedMonth}.xlsx`);
    if (!fileName) return;

    const payrolls = [...monthPayrolls].sort((a, b) => dayjs(a.created_at).valueOf() - dayjs(b.created_at).valueOf());

    if (payrolls.length === 0) {
      toast.error('No hay datos de nómina para el mes seleccionado');
      return;
    }

    const uniqueWeeks = Array.from(new Set(payrolls.map((payroll) => payroll.semana)));
    uniqueWeeks.sort((a, b) => {
      const aValue = getPayrollWeekSortValue(a);
      const bValue = getPayrollWeekSortValue(b);
      if (typeof aValue === 'number' && typeof bValue === 'number') return aValue - bValue;
      return String(aValue).localeCompare(String(bValue));
    });

    const reportData = empleados
      .map((emp) => {
        const row: Record<string, string | number> = {
          ID: emp.codigo_empleado || '---',
          Nombre: emp.nombre,
          Puesto: emp.puesto || '---',
          Correo: emp.email || '---',
          'Salario por Hora': emp.salario_hora,
          'Salario por Día': Number((emp.salario_hora * 8).toFixed(2)),
        };

        let totalMes = 0;
        uniqueWeeks.forEach((week) => {
          const weekRecords = payrolls.filter((payroll) => payroll.empleado_id === emp.id && payroll.semana === week);
          const weekHours = weekRecords.reduce((sum, payroll) => sum + (payroll.horas || 0), 0);
          const weekTotal = weekRecords.reduce((sum, payroll) => sum + (payroll.pago_total || 0), 0);

          row[`Horas ${week}`] = weekHours;
          row[`Salario ${week}`] = weekTotal;
          totalMes += weekTotal;
        });

        row['Total Mes'] = totalMes;
        return row;
      })
      .filter((row) => Number(row['Total Mes']) > 0);

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(reportData), 'Nómina Mensual');
    XLSX.writeFile(workbook, fileName);
    toast.success('Reporte de nómina generado correctamente');
    } finally {
      guard.finish();
    }
  };

  const exportMonthlySchedules = () => {
    const guard = startGuardedAction('reports:export-monthly-schedules', { cooldownMs: 3000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    try {
    const fileName = requestExportFileName(`Horarios-Mensuales-ARJE-${selectedMonth}.xlsx`);
    if (!fileName) return;

    const rows = monthAttendances.map((asistencia) => {
      const empleado = empleados.find((current) => current.id === asistencia.empleado_id);
      const status = getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia, attendanceStatuses);

      return {
        ID: empleado?.codigo_empleado || '',
        Nombre: empleado?.nombre || asistencia.empleado_id,
        Fecha: asistencia.fecha,
        Estado: status.key,
        Entrada: asistencia.entrada || '',
        Salida: asistencia.salida || '',
        'Horas Manuales': asistencia.horas_manual ?? '',
        Notas: asistencia.notas || '',
      };
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), 'Asistencias');
    XLSX.writeFile(workbook, fileName);
    addAuditLog({
      action: 'export',
      entity: 'reporte',
      summary: `Exportó horarios mensuales ${selectedMonth}`,
      after: { month: selectedMonth, attendance_count: rows.length },
    });
    toast.success('Horarios mensuales exportados');
    } finally {
      guard.finish();
    }
  };

  const importAttendanceBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const guard = startGuardedAction('reports:import-attendance-backup', { cooldownMs: 3000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    setIsImporting(true);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const attendanceSheet = workbook.Sheets.Asistencias || workbook.Sheets.Horarios || workbook.Sheets[workbook.SheetNames[0]];
      const statusSheet = workbook.Sheets.EstadosAsistencia;
      const availableStatuses = [...attendanceStatuses];

      if (statusSheet) {
        const statusRows = XLSX.utils.sheet_to_json<ImportRow>(statusSheet, { defval: '', raw: true });
        statusRows.forEach((row) => {
          const label = normalizeString(getCellValue(row, ['Nombre', 'Label', 'Estado']));
          const key = normalizeStatusKey(getCellValue(row, ['Clave', 'Key']) || label);
          if (!label || !key) return;

          const payload = {
            key,
            label,
            color: (colorOptions.includes(normalizeString(getCellValue(row, ['Color'])) as AttendanceStatus['color'])
              ? normalizeString(getCellValue(row, ['Color']))
              : 'slate') as AttendanceStatus['color'],
            requires_time: normalizeStatusKey(getCellValue(row, ['RequiereHorario'])) === 'si',
            counts_as_absence: normalizeStatusKey(getCellValue(row, ['CuentaAusencia'])) === 'si',
            default_payable_hours: parseNumericHours(getCellValue(row, ['HorasPagables'])) ?? 0,
            allows_manual_hours: normalizeStatusKey(getCellValue(row, ['PermiteHorasManuales'])) === 'si',
            active: normalizeStatusKey(getCellValue(row, ['Activo'])) !== 'no',
          };

          if (attendanceStatuses.some((status) => status.key === key)) {
            updateAttendanceStatus(key, payload);
            const existingIndex = availableStatuses.findIndex((status) => status.key === key);
            if (existingIndex >= 0) availableStatuses[existingIndex] = { ...availableStatuses[existingIndex], ...payload };
          } else {
            addAttendanceStatus(payload);
            availableStatuses.push({ ...payload, id: key, created_at: new Date() });
          }
        });
      }

      if (!attendanceSheet) {
        toast.error('El archivo no contiene hoja de asistencias u horarios');
        return;
      }

      const rows = XLSX.utils.sheet_to_json<ImportRow>(attendanceSheet, { defval: '', raw: true });
      let skipped = 0;
      const normalizedAttendances: Array<Omit<Asistencia, 'id'>> = [];

      rows.forEach((row) => {
        const code = normalizeStatusKey(getCellValue(row, ['ID', 'Codigo', 'Código', 'Codigo Empleado']));
        const name = normalizeStatusKey(getCellValue(row, ['Nombre', 'Empleado']));
        const empleadoId = (code && employeeLookup.byCode.get(code)) || (name && employeeLookup.byName.get(name));
        const fecha = normalizeImportDate(getCellValue(row, ['Fecha', 'Dia', 'Día']));
        const rawStatus = getCellValue(row, ['Estado', 'Tipo', 'Tipo Dia', 'Tipo_Dia']);
        const normalizedStatus = normalizeStatusKey(rawStatus);
        const statusKey = (
          availableStatuses.find((status) => normalizeStatusKey(status.key) === normalizedStatus || normalizeStatusKey(status.label) === normalizedStatus)?.key ||
          resolveStatusKey(rawStatus)
        );

        if (!empleadoId || !fecha || !statusKey) {
          skipped += 1;
          return;
        }

        normalizedAttendances.push({
          tenant_id: activeTenant.id,
          empleado_id: empleadoId,
          fecha,
          tipo_dia: statusKey,
          attendance_status_id: statusKey,
          entrada: normalizeTimeValue(getCellValue(row, ['Entrada'])) || null,
          salida: normalizeTimeValue(getCellValue(row, ['Salida'])) || null,
          horas_manual: parseNumericHours(getCellValue(row, ['Horas Manuales', 'HorasManual', 'Horas'])) ?? null,
          total_horas: 0,
          notas: normalizeString(getCellValue(row, ['Notas', 'Nota', 'Comentarios'])),
        });
      });

      if (normalizedAttendances.length === 0) {
        toast.error('No se encontró ninguna asistencia válida para importar');
        return;
      }

      const result = importAsistencias(normalizedAttendances);
      addAuditLog({
        action: 'import',
        entity: 'reporte',
        summary: `Restauró horarios desde Excel: ${result.created} creados, ${result.updated} actualizados`,
        after: { created: result.created, updated: result.updated, skipped },
      });
      toast.success(`Importación lista: ${result.created} creados, ${result.updated} actualizados${skipped ? `, ${skipped} omitidos` : ''}.`);
    } catch (error) {
      console.error(error);
      toast.error('No se pudo importar el respaldo de horarios');
    } finally {
      setIsImporting(false);
      guard.finish();
    }
  };

  const handleCleanup = () => {
    if (!hasMonthlyBackup) {
      toast.error('Debes descargar el backup mensual antes de limpiar horarios.');
      return;
    }

    const guard = startGuardedAction('reports:cleanup-attendance-month', { cooldownMs: 5000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    setIsCleaning(true);
    try {
      const deleted = deleteAttendanceByMonth(selectedMonth);
      toast.success(`Limpieza completa: ${deleted} horarios eliminados`);
      setHasMonthlyBackup(false);
    } catch (error) {
      console.error(error);
      toast.error('No se pudieron limpiar los horarios del mes');
    } finally {
      setIsCleaning(false);
      guard.finish();
    }
  };

  const handleAddStatus = () => {
    const label = newStatusLabel.trim();
    if (!label) {
      toast.error('Escribe el nombre del estado');
      return;
    }

    try {
      addAttendanceStatus({
        key: normalizeStatusKey(label),
        label,
        color: newStatusColor,
        requires_time: false,
        counts_as_absence: false,
        default_payable_hours: Math.max(0, Number(newStatusHours) || 0),
        allows_manual_hours: false,
        active: true,
      });
      setNewStatusLabel('');
      setNewStatusHours('0');
      toast.success('Estado de asistencia creado');
    } catch (error) {
      console.error(error);
      toast.error(error instanceof Error ? error.message : 'No se pudo crear el estado');
    }
  };

  const totalDocs = empleados.length + asistencias.length + nominas.length + auditLogs.length;
  const usagePercent = (totalDocs / 50000 * 100).toFixed(2);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-primary">Reportes Mensuales</h2>
          <p className="text-muted-foreground">Respaldos, resúmenes, limpieza de horarios y ajustes operativos.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="selected-month">Mes de trabajo</Label>
          <Input
            id="selected-month"
            type="month"
            value={selectedMonth}
            onChange={(event) => {
              setSelectedMonth(event.target.value);
              setHasMonthlyBackup(false);
            }}
            className="bg-background border-border"
          />
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Horas Pagables</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-primary">{monthlySummary.payableHours.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">{monthlySummary.attendanceRecords} registros</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Asistencia</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-green-600">{monthlySummary.workedDays}</div>
            <p className="text-xs text-muted-foreground">trabajados / {monthlySummary.restDays} descansos</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Ausencias</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-red-600">{monthlySummary.absenceDays}</div>
            <p className="text-xs text-muted-foreground">{monthlySummary.vacationOrSuspendedDays} vacaciones/suspendidos</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Pagado</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-primary">{formatCurrency(monthlySummary.payrollTotal)}</div>
            <p className="text-xs text-muted-foreground">{monthlySummary.payrollCount} nóminas</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-card border-border text-foreground">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <TableIcon className="w-5 h-5 text-green-500" />
              Backups y Exportaciones
            </CardTitle>
            <CardDescription>Genera respaldos antes de limpiar horarios para liberar espacio.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button onClick={exportMonthlyBackup} className="w-full bg-green-600 hover:bg-green-700 text-white">
              <FileDown className="mr-2 h-4 w-4" />
              Descargar Backup Mensual Completo
            </Button>
            <Button onClick={generatePayrollExcel} variant="outline" className="w-full">
              Descargar Nómina Detallada
            </Button>
            <Button onClick={exportMonthlySchedules} variant="outline" className="w-full">
              Exportar Horarios del Mes
            </Button>
            <input id="monthly-backup-import" type="file" accept=".xlsx,.xls" className="hidden" onChange={importAttendanceBackup} />
            <Button
              type="button"
              variant="outline"
              onClick={() => document.getElementById('monthly-backup-import')?.click()}
              disabled={isImporting}
              className="w-full"
            >
              <FileUp className="mr-2 h-4 w-4" />
              {isImporting ? 'Importando...' : 'Importar / Restaurar Horarios'}
            </Button>
            {hasMonthlyBackup && (
              <p className="text-xs text-green-600 flex items-center gap-1 justify-center">
                <CheckCircle2 className="w-3 h-3" /> Backup mensual descargado. Limpieza habilitada.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border text-foreground border-red-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="w-5 h-5" />
              Limpieza de Horarios
            </CardTitle>
            <CardDescription>Borra solo asistencias/horarios del mes seleccionado.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-red-50 border border-red-100 p-4 rounded-lg flex gap-3">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              <div className="text-xs text-red-800 space-y-1">
                <p className="font-bold text-red-700">ADVERTENCIA</p>
                <p>Esta acción elimina horarios/asistencias de {selectedMonth}. Conserva empleados, nóminas, estados y auditoría.</p>
              </div>
            </div>

            <Dialog>
              <DialogTrigger render={<Button variant="destructive" className="w-full" disabled={!hasMonthlyBackup} />}>
                Limpiar Horarios del Mes
              </DialogTrigger>
              <DialogContent className="bg-card border-border text-foreground">
                <DialogHeader>
                  <DialogTitle className="text-red-600">¿Eliminar horarios de {selectedMonth}?</DialogTitle>
                  <DialogDescription>Solo se borrarán asistencias del mes. El backup mensual debe estar descargado.</DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-0">
                  <DialogTrigger render={<Button variant="ghost" className="text-muted-foreground" />}>
                    Cancelar
                  </DialogTrigger>
                  <Button variant="destructive" onClick={handleCleanup} disabled={isCleaning}>
                    {isCleaning ? 'Limpiando...' : 'Sí, limpiar horarios'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border text-foreground">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 text-primary">
            <Settings className="w-4 h-4" />
            Ajustes de Estados de Asistencia
          </CardTitle>
          <CardDescription>Define cómo cada estado afecta las horas pagables de nómina.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[1fr_120px_120px_auto]">
            <Input placeholder="Nuevo estado" value={newStatusLabel} onChange={(event) => setNewStatusLabel(event.target.value)} />
            <Input type="number" min="0" step="0.5" value={newStatusHours} onChange={(event) => setNewStatusHours(event.target.value)} />
            <select
              value={newStatusColor}
              onChange={(event) => setNewStatusColor(event.target.value as AttendanceStatus['color'])}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            >
              {colorOptions.map((color) => (
                <option key={color} value={color}>{color}</option>
              ))}
            </select>
            <Button onClick={handleAddStatus}>
              <Plus className="mr-2 h-4 w-4" />
              Agregar
            </Button>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Estado</TableHead>
                  <TableHead>Horas</TableHead>
                  <TableHead>Horario</TableHead>
                  <TableHead>Manual</TableHead>
                  <TableHead>Ausencia</TableHead>
                  <TableHead>Activo</TableHead>
                  <TableHead>Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {attendanceStatuses.map((status) => (
                  <TableRow key={status.key}>
                    <TableCell>
                      <div className="flex flex-col gap-1">
                        <Badge className={cn('w-fit', statusTone[status.color])}>{status.label}</Badge>
                        <span className="text-[10px] font-mono text-muted-foreground">{status.key}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min="0"
                        step="0.5"
                        defaultValue={status.default_payable_hours}
                        onBlur={(event) => updateAttendanceStatus(status.key, { default_payable_hours: Number(event.target.value) || 0 })}
                        className="w-20"
                      />
                    </TableCell>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={status.requires_time}
                        onChange={(event) => updateAttendanceStatus(status.key, { requires_time: event.target.checked })}
                        className="accent-primary"
                      />
                    </TableCell>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={status.allows_manual_hours}
                        onChange={(event) => updateAttendanceStatus(status.key, { allows_manual_hours: event.target.checked })}
                        className="accent-primary"
                      />
                    </TableCell>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={status.counts_as_absence}
                        onChange={(event) => updateAttendanceStatus(status.key, { counts_as_absence: event.target.checked })}
                        className="accent-primary"
                      />
                    </TableCell>
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={status.active}
                        onChange={(event) => updateAttendanceStatus(status.key, { active: event.target.checked })}
                        className="accent-primary"
                      />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => updateAttendanceStatus(status.key, { default_payable_hours: status.default_payable_hours })}
                      >
                        <Save className="mr-2 h-3 w-3" />
                        Guardado
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border text-foreground">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2 text-primary">
            <Info className="w-4 h-4 text-muted-foreground" />
            Información de Almacenamiento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4 mb-4">
              <div className="text-center p-2 bg-muted rounded">
                <p className="text-[10px] text-muted-foreground uppercase">Asistencias</p>
                <p className="text-lg font-bold">{asistencias.length}</p>
              </div>
              <div className="text-center p-2 bg-muted rounded">
                <p className="text-[10px] text-muted-foreground uppercase">Empleados</p>
                <p className="text-lg font-bold">{empleados.length}</p>
              </div>
              <div className="text-center p-2 bg-muted rounded">
                <p className="text-[10px] text-muted-foreground uppercase">Nóminas</p>
                <p className="text-lg font-bold">{nominas.length}</p>
              </div>
              <div className="text-center p-2 bg-muted rounded">
                <p className="text-[10px] text-muted-foreground uppercase">Auditoría</p>
                <p className="text-lg font-bold">{auditLogs.length}</p>
              </div>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Uso de almacenamiento local</span>
              <span className="font-mono">Estimado: {usagePercent}%</span>
            </div>
            <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
              <div className="bg-primary h-full transition-all duration-500" style={{ width: `${Math.min(100, Number(usagePercent))}%` }} />
            </div>
            <p className="text-[10px] text-muted-foreground">
              En Supabase básico, usa el backup mensual completo antes de limpiar horarios antiguos.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
