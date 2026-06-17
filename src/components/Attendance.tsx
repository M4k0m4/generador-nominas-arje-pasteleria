import React, { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import * as XLSX from 'xlsx';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  LogOut,
  Info,
  Upload,
  Download,
  FileSpreadsheet,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../store/useAppStore';
import { Asistencia, AttendanceStatus, Empleado } from '../types';
import { cn } from '../lib/utils';
import {
  getAttendancePayableHours,
  getAttendanceStatusByKey,
  getStartOfPayCycle,
  getWeekTagFromDate,
  normalizeAttendanceRecord,
  normalizeStatusKey,
  normalizeTimeValue,
  parseNumericHours,
  PayCycle,
} from '../lib/attendance';
import { requestExportFileName } from '../lib/export';
import { getGuardMessage, startGuardedAction } from '../lib/requestGuard';

dayjs.extend(customParseFormat);

type ImportRow = Record<string, string | number | boolean | null | undefined>;

const SCHEDULE_IMPORT_TEMPLATE = [
  {
    ID: 'EMP-001',
    Nombre: 'Juan Perez',
    Fecha: '2026-04-13',
    Estado: 'trabajado',
    Entrada: '08:00',
    Salida: '16:00',
    'Horas Manuales': '',
    Notas: '',
  },
  {
    ID: 'EMP-001',
    Nombre: 'Juan Perez',
    Fecha: '2026-04-14',
    Estado: 'descanso',
    Entrada: '',
    Salida: '',
    'Horas Manuales': '',
    Notas: '',
  },
  {
    ID: 'EMP-002',
    Nombre: 'Sara Lopez',
    Fecha: '2026-04-14',
    Estado: 'trabajado',
    Entrada: '',
    Salida: '',
    'Horas Manuales': 8,
    Notas: 'Turno manual',
  },
];

const getCellValue = (row: ImportRow, aliases: string[]) => {
  const normalizedEntries = Object.entries(row).map(([key, value]) => [
    key.trim().toLowerCase(),
    value,
  ] as const);

  for (const alias of aliases) {
    const match = normalizedEntries.find(([key]) => key === alias.trim().toLowerCase());
    if (match) return match[1];
  }

  return undefined;
};

const normalizeString = (value: unknown) => String(value ?? '').trim();

const statusTextTone: Record<AttendanceStatus['color'], string> = {
  green: 'text-green-700 border-green-200',
  red: 'text-red-700 border-red-200',
  blue: 'text-blue-700 border-blue-200',
  amber: 'text-amber-700 border-amber-200',
  violet: 'text-violet-700 border-violet-200',
  slate: 'text-slate-700 border-slate-200',
  zinc: 'text-zinc-700 border-zinc-200',
  cyan: 'text-cyan-700 border-cyan-200',
};

const statusButtonTone: Record<AttendanceStatus['color'], string> = {
  green: 'bg-green-600 text-white hover:bg-green-700',
  red: 'bg-red-600 text-white hover:bg-red-700',
  blue: 'bg-blue-600 text-white hover:bg-blue-700',
  amber: 'bg-amber-500 text-white hover:bg-amber-600',
  violet: 'bg-violet-600 text-white hover:bg-violet-700',
  slate: 'bg-slate-600 text-white hover:bg-slate-700',
  zinc: 'bg-zinc-600 text-white hover:bg-zinc-700',
  cyan: 'bg-cyan-600 text-white hover:bg-cyan-700',
};

const statusEmoji: Record<string, string> = {
  trabajado: '✓',
  descanso: '○',
  falta: '×',
  vacaciones: 'V',
  suspendido: '!',
  permiso_con_goce: 'P',
  permiso_sin_goce: 'P',
  incapacidad: 'I',
};

const normalizeTipoDia = (value: unknown, row: ImportRow, statuses: AttendanceStatus[]): string | null => {
  const normalized = normalizeStatusKey(value);

  const matchedStatus = statuses.find((status) =>
    normalizeStatusKey(status.key) === normalized || normalizeStatusKey(status.label) === normalized
  );
  if (matchedStatus) return matchedStatus.key;

  if (normalized) return null;

  const hasHoursData = Boolean(
    normalizeTimeValue(getCellValue(row, ['entrada'])) ||
      normalizeTimeValue(getCellValue(row, ['salida'])) ||
      parseNumericHours(getCellValue(row, ['horas manuales', 'horas_manual', 'horas']))
  );

  return hasHoursData ? 'trabajado' : 'falta';
};

const normalizeImportDate = (value: unknown): string | null => {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value === 'number') {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (!parsed) return null;

    return dayjs(new Date(parsed.y, parsed.m - 1, parsed.d)).format('YYYY-MM-DD');
  }

  const raw = normalizeString(value);
  if (!raw) return null;

  const formats = ['YYYY-MM-DD', 'DD/MM/YYYY', 'D/M/YYYY', 'DD-MM-YYYY', 'D-M-YYYY', 'MM/DD/YYYY'];
  for (const format of formats) {
    const parsed = dayjs(raw, format, true);
    if (parsed.isValid()) {
      return parsed.format('YYYY-MM-DD');
    }
  }

  const fallback = dayjs(raw);
  return fallback.isValid() ? fallback.format('YYYY-MM-DD') : null;
};

const getEmployeePayCycle = (empleado: Empleado): PayCycle =>
  empleado.dia_pago === 'viernes' ? 'viernes' : 'sabado';

const getPayCycleLabel = (cycle: PayCycle) => (cycle === 'viernes' ? 'Sab-Vie' : 'Dom-Sab');

const getWeekSurfaceTone = (date: dayjs.Dayjs) => {
  const reference = dayjs('2026-01-04');
  const diffWeeks = Math.abs(date.startOf('week').diff(reference, 'week'));
  return diffWeeks % 2 === 0;
};

const buildDefaultAttendance = (empleadoId: string, fecha: string, weekTag: string): Omit<Asistencia, 'id'> => ({
  empleado_id: empleadoId,
  fecha,
  entrada: null,
  salida: null,
  tipo_dia: 'falta',
  attendance_status_id: 'falta',
  horas_manual: null,
  total_horas: 0,
  notas: '',
  semana: weekTag,
});

export function Attendance() {
  const { empleados, asistencias, attendanceStatuses, addAsistencia, updateAsistencia, deleteAsistencia, importAsistencias } = useAppStore();
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [payCycle, setPayCycle] = useState<PayCycle>('sabado');
  const [isImporting, setIsImporting] = useState(false);
  const [editingDay, setEditingDay] = useState<{ empId: string, fecha: string } | null>(null);
  const [attendanceToDelete, setAttendanceToDelete] = useState<Asistencia | null>(null);

  const startOfWeek = getStartOfPayCycle(selectedDate, payCycle);
  const isTintedWeek = getWeekSurfaceTone(startOfWeek);
  const daysOfWeek = useMemo(
    () => Array.from({ length: 7 }, (_, i) => startOfWeek.add(i, 'day')),
    [startOfWeek]
  );

  const filteredEmpleados = useMemo(
    () =>
      empleados
        .filter((empleado) => empleado.activo)
        .filter((empleado) => {
          // Empleados sin dia_pago configurado aparecen en ambos ciclos
          if (!empleado.dia_pago || empleado.dia_pago === 'lunes') return true;
          if (payCycle === 'viernes') return empleado.dia_pago === 'viernes';
          return empleado.dia_pago === 'sabado';
        }),
    [empleados, payCycle]
  );
  const activeStatuses = useMemo(
    () => attendanceStatuses.filter((status) => status.active),
    [attendanceStatuses]
  );

  const asistenciasMap = useMemo(() => {
    const startStr = startOfWeek.format('YYYY-MM-DD');
    const endStr = startOfWeek.add(6, 'day').format('YYYY-MM-DD');
    const data: Record<string, Record<string, Asistencia>> = {};

    asistencias
      .filter((asistencia) => asistencia.fecha >= startStr && asistencia.fecha <= endStr)
      .map((asistencia) => normalizeAttendanceRecord(asistencia, attendanceStatuses))
      .forEach((asistencia) => {
        if (!data[asistencia.empleado_id]) data[asistencia.empleado_id] = {};
        data[asistencia.empleado_id][asistencia.fecha] = asistencia;
      });

    return data;
  }, [asistencias, attendanceStatuses, startOfWeek]);

  const employeeLookup = useMemo(() => {
    const byCode = new Map<string, Empleado>();
    const byName = new Map<string, Empleado>();

    empleados.forEach((empleado) => {
      const code = normalizeString(empleado.codigo_empleado).toLowerCase();
      const name = normalizeString(empleado.nombre).toLowerCase();

      if (code) byCode.set(code, empleado);
      if (name) byName.set(name, empleado);
    });

    return { byCode, byName };
  }, [empleados]);

  const handleUpdate = (empleadoId: string, fecha: string, field: keyof Asistencia, value: unknown) => {
    handleUpdateFields(empleadoId, fecha, { [field]: value } as Partial<Asistencia>);
  };

  const handleUpdateFields = (empleadoId: string, fecha: string, data: Partial<Asistencia>) => {
    const weekTag = getWeekTagFromDate(startOfWeek);
    const current =
      asistenciasMap[empleadoId]?.[fecha] || buildDefaultAttendance(empleadoId, fecha, weekTag);

    const updated = normalizeAttendanceRecord({
      ...current,
      ...data,
      semana: weekTag,
    }, attendanceStatuses);

    try {
      if ('id' in current && current.id) {
        updateAsistencia(current.id, updated);
      } else {
        addAsistencia(updated);
      }
    } catch (err) {
      console.error(err);
      toast.error('No se pudo guardar la asistencia');
    }
  };

  const getWeeklyTotal = (empleadoId: string): number => {
    const empAsis = Object.values(asistenciasMap[empleadoId] || {}) as Asistencia[];
    return empAsis.reduce((acc, curr) => acc + getAttendancePayableHours(curr, attendanceStatuses), 0);
  };

  const handleDeleteAttendance = () => {
    if (!attendanceToDelete?.id) return;

    try {
      deleteAsistencia(attendanceToDelete.id);
      toast.success('Asistencia eliminada correctamente');
      setAttendanceToDelete(null);
    } catch (err) {
      console.error(err);
      toast.error('No se pudo eliminar la asistencia');
    }
  };

  const downloadScheduleTemplate = () => {
    const fileName = requestExportFileName('Plantilla-Horarios-ARJE.xlsx');
    if (!fileName) return;

    const worksheet = XLSX.utils.json_to_sheet(SCHEDULE_IMPORT_TEMPLATE);
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 28 },
      { wch: 14 },
      { wch: 14 },
      { wch: 10 },
      { wch: 10 },
      { wch: 16 },
      { wch: 24 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla Horarios');
    XLSX.writeFile(workbook, fileName);
  };

  const exportSchedules = () => {
    const guard = startGuardedAction('attendance:export-schedules', { cooldownMs: 3000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    try {
    const activeEmployees = empleados.filter((empleado) => empleado.activo);
    if (activeEmployees.length === 0) {
      toast.error('No hay empleados activos para exportar');
      return;
    }

    const fileName = requestExportFileName(
      `Horarios-Todos-${selectedDate.format('YYYY-MM-DD')}.xlsx`
    );
    if (!fileName) return;

    const attendanceByEmployeeAndDate = new Map<string, Asistencia>();
    asistencias
      .map((asistencia) => normalizeAttendanceRecord(asistencia, attendanceStatuses))
      .forEach((asistencia) => {
        attendanceByEmployeeAndDate.set(`${asistencia.empleado_id}__${asistencia.fecha}`, asistencia);
      });

    const exportData = activeEmployees.flatMap((empleado) => {
      const employeeCycle = getEmployeePayCycle(empleado);
      const employeeStartOfWeek = getStartOfPayCycle(selectedDate, employeeCycle);
      const employeeDaysOfWeek = Array.from({ length: 7 }, (_, i) => employeeStartOfWeek.add(i, 'day'));

      return employeeDaysOfWeek.map((day) => {
        const fecha = day.format('YYYY-MM-DD');
        const weekTag = getWeekTagFromDate(employeeStartOfWeek);
        const asistencia =
          attendanceByEmployeeAndDate.get(`${empleado.id}__${fecha}`) ||
          normalizeAttendanceRecord(buildDefaultAttendance(empleado.id, fecha, weekTag), attendanceStatuses);

        return {
          ID: empleado.codigo_empleado || '',
          Nombre: empleado.nombre,
          'Ciclo de Pago': getPayCycleLabel(employeeCycle),
          'Inicio Semana': employeeStartOfWeek.format('YYYY-MM-DD'),
          'Fin Semana': employeeStartOfWeek.add(6, 'day').format('YYYY-MM-DD'),
          Fecha: fecha,
          Estado: getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia, attendanceStatuses).key,
          Entrada: asistencia.entrada || '',
          Salida: asistencia.salida || '',
          'Horas Manuales': asistencia.horas_manual ?? '',
          Notas: asistencia.notas || '',
        };
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 28 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
      { wch: 10 },
      { wch: 10 },
      { wch: 16 },
      { wch: 24 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Horarios');
    XLSX.writeFile(workbook, fileName);
    toast.success('Horarios exportados correctamente');
    } finally {
      guard.finish();
    }
  };

  const handleImportSchedules = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    const guard = startGuardedAction('attendance:import-schedules', { cooldownMs: 3000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    setIsImporting(true);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];

      if (!firstSheetName) {
        toast.error('El archivo no contiene hojas para importar');
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json<ImportRow>(sheet, {
        defval: '',
        raw: true,
      });

      if (rows.length === 0) {
        toast.error('El archivo no contiene horarios para importar');
        return;
      }

      let skipped = 0;
      const normalizedAttendances: Array<Omit<Asistencia, 'id'>> = [];

      rows.forEach((row) => {
        const code = normalizeString(getCellValue(row, ['id', 'codigo', 'código', 'codigo empleado', 'código empleado'])).toLowerCase();
        const name = normalizeString(getCellValue(row, ['nombre', 'empleado', 'nombre completo'])).toLowerCase();
        const empleado = (code && employeeLookup.byCode.get(code)) || (name && employeeLookup.byName.get(name));
        const fecha = normalizeImportDate(getCellValue(row, ['fecha', 'dia', 'día']));

        if (!empleado || !fecha) {
          skipped += 1;
          return;
        }

        const tipo_dia = normalizeTipoDia(getCellValue(row, ['estado', 'estatus', 'tipo', 'tipo dia', 'tipo_dia']), row, attendanceStatuses);
        const cycleStart = getStartOfPayCycle(dayjs(fecha), getEmployeePayCycle(empleado));

        if (!tipo_dia) {
          skipped += 1;
          return;
        }

        normalizedAttendances.push({
          empleado_id: empleado.id,
          fecha,
          tipo_dia,
          attendance_status_id: tipo_dia,
          entrada: normalizeTimeValue(getCellValue(row, ['entrada'])) || null,
          salida: normalizeTimeValue(getCellValue(row, ['salida'])) || null,
          horas_manual: parseNumericHours(getCellValue(row, ['horas manuales', 'horas_manual', 'horas'])) ?? null,
          notas: normalizeString(getCellValue(row, ['notas', 'nota', 'comentarios', 'comentario'])),
          semana: getWeekTagFromDate(cycleStart),
          total_horas: 0,
        });
      });

      if (normalizedAttendances.length === 0) {
        toast.error('No se encontró ninguna fila válida. Revisa ID/Nombre y Fecha.');
        return;
      }

      const result = importAsistencias(normalizedAttendances);
      toast.success(
        `Horarios importados: ${result.created} creados, ${result.updated} actualizados${skipped ? `, ${skipped} omitidos` : ''}.`
      );
    } catch (error) {
      console.error(error);
      toast.error('No se pudo importar el archivo de horarios');
    } finally {
      setIsImporting(false);
      guard.finish();
    }
  };

  const editingAsis = editingDay ? 
    (asistenciasMap[editingDay.empId]?.[editingDay.fecha] || 
     normalizeAttendanceRecord(buildDefaultAttendance(editingDay.empId, editingDay.fecha, getWeekTagFromDate(startOfWeek)), attendanceStatuses))
    : null;
  const editingEmp = editingDay ? empleados.find(e => e.id === editingDay.empId) : null;

  return (
    <div className="space-y-6">
      <header className="space-y-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-primary">Asistencia</h2>
          <p className="text-sm text-muted-foreground">Gestiona las horas trabajadas del equipo.</p>
        </div>

        <div className="rounded-xl border border-border bg-card/70 p-3 shadow-sm">
          <input
            id="attendance-import"
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleImportSchedules}
          />

          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:flex xl:items-center">
            <Button
              type="button"
              variant="outline"
              onClick={() => document.getElementById('attendance-import')?.click()}
              disabled={isImporting}
              className="h-10 justify-center border-border text-foreground"
            >
              <Upload className="mr-2 h-4 w-4" />
              {isImporting ? 'Importando...' : 'Importar Horarios'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={exportSchedules}
              className="h-10 justify-center border-border text-foreground"
            >
              <Download className="mr-2 h-4 w-4" />
              Exportar Horarios
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={downloadScheduleTemplate}
              className="h-10 justify-center border-border text-foreground"
            >
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              Descargar Plantilla
            </Button>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
              <div className={cn(
                "p-1 rounded-lg flex gap-1 transition-colors duration-300 sm:w-auto",
                isTintedWeek ? "bg-violet-100/70" : "bg-muted"
              )}>
                <Button
                  variant={payCycle === 'viernes' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setPayCycle('viernes')}
                  className="h-8 px-3 text-[11px] font-black flex-1 sm:flex-none"
                >
                  Sab-Vie
                </Button>
                <Button
                  variant={payCycle === 'sabado' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setPayCycle('sabado')}
                  className="h-8 px-3 text-[11px] font-black flex-1 sm:flex-none"
                >
                  Dom-Sab
                </Button>
              </div>

              <div className={cn(
                "flex items-center gap-1 border p-1 rounded-lg transition-all duration-300 sm:min-w-[330px]",
                isTintedWeek ? "bg-violet-100/60 border-violet-300 shadow-[0_0_0_1px_rgba(139,92,246,0.08)]" : "bg-background border-border"
              )}>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedDate(dayjs())}
                  className="text-[10px] h-8 px-3 font-black uppercase tracking-wide"
                >
                  Hoy
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedDate(selectedDate.subtract(1, 'week'))}
                  className="text-muted-foreground hover:text-primary h-8 w-8 shrink-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="px-2 py-1 text-xs font-semibold text-foreground flex items-center gap-2 flex-1 justify-center">
                  <CalendarIcon className="h-3 w-3 text-primary shrink-0" />
                  <span className="whitespace-nowrap">
                    {startOfWeek.format('DD MMM')} - {startOfWeek.add(6, 'day').format('DD MMM')}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedDate(selectedDate.add(1, 'week'))}
                  className="text-muted-foreground hover:text-primary h-8 w-8 shrink-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="relative">
        <div className={cn(
          "overflow-x-auto rounded-xl border shadow-sm transition-colors duration-300",
          isTintedWeek ? "border-violet-200 bg-violet-50/55" : "border-border bg-card"
        )}>
          <Table>
            <TableHeader className={cn(isTintedWeek ? "bg-violet-100/70" : "bg-muted/80")}>
              <TableRow className="border-b-2 border-border hover:bg-transparent">
                <TableHead className={cn(
                  "text-primary font-bold min-w-[84px] md:min-w-[138px] sticky left-0 z-30 border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]",
                  isTintedWeek ? "bg-violet-100/95" : "bg-muted/95"
                )}>
                  Empleado
                </TableHead>
                {daysOfWeek.map((day, idx) => (
                  <TableHead
                    key={day.format('YYYY-MM-DD')}
                    className={cn(
                      'text-muted-foreground text-center min-w-[140px] md:min-w-[160px] border-r border-border/60',
                      idx % 2 === 0 ? 'bg-muted/30' : 'bg-background'
                    )}
                  >
                    <div className="text-[10px] uppercase tracking-widest opacity-70 font-bold">{day.format('ddd')}</div>
                    <div
                      className={cn(
                        'text-xs md:text-sm font-black',
                        day.isSame(dayjs(), 'day') ? 'text-primary scale-110' : 'text-foreground'
                      )}
                    >
                      {day.format('DD/MM')}
                    </div>
                  </TableHead>
                ))}
                <TableHead className="text-primary text-center font-black bg-muted/95 sticky right-0 z-30 border-l border-border shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)] min-w-[70px] md:min-w-[80px]">
                  Total
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmpleados.map((emp) => (
                <TableRow key={emp.id} className="border-b border-border/50 hover:bg-primary/5 transition-colors">
                  <TableCell className={cn(
                    "font-bold sticky left-0 z-20 border-r border-border shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]",
                    isTintedWeek ? "bg-violet-50/80" : "bg-background"
                  )}>
                    <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] md:text-xs font-black border border-primary/20 flex-shrink-0">
                        {emp.nombre.charAt(0)}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] md:text-sm text-foreground leading-tight break-words md:truncate max-w-[64px] md:max-w-[104px]">
                          {emp.nombre}
                        </span>
                        {emp.tipo_contrato === 'eventual' && (
                          <span className="text-[8px] bg-orange-100 border border-orange-300 text-orange-700 px-1 py-0.5 rounded-full font-black uppercase tracking-wide w-fit">
                            EVENTUAL
                          </span>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  {daysOfWeek.map((day, idx) => {
                    const fecha = day.format('YYYY-MM-DD');
                    const weekTag = getWeekTagFromDate(startOfWeek);
                    const asis =
                      asistenciasMap[emp.id]?.[fecha] ||
                      normalizeAttendanceRecord(buildDefaultAttendance(emp.id, fecha, weekTag), attendanceStatuses);
                    const status = getAttendanceStatusByKey(asis.attendance_status_id || asis.tipo_dia, attendanceStatuses);
                    const payableHours = getAttendancePayableHours(asis, attendanceStatuses);

                    return (
                      <TableCell
                        key={fecha}
                        className={cn(
                          'p-2 md:p-3 border-r border-border/40 transition-colors',
                          idx % 2 === 0 ? 'bg-muted/5' : 'bg-transparent',
                          payableHours > 0 && 'bg-green-50/30'
                        )}
                      >
                        <button
                          onClick={() => setEditingDay({ empId: emp.id, fecha })}
                          className="w-full h-full min-h-[60px] flex flex-col items-center justify-center p-2 rounded-lg hover:bg-muted/50 transition-colors gap-1 outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          <span className={cn("text-[10px] md:text-xs font-black uppercase", statusTextTone[status.color])}>
                            {statusEmoji[status.key] || '•'} {status.label}
                          </span>
                          <Badge variant="outline" className={cn("bg-white text-[9px] md:text-[10px] font-bold", statusTextTone[status.color])}>
                            {status.requires_time
                              ? (asis.entrada && asis.salida ? `${asis.entrada} - ${asis.salida}` : (asis.horas_manual ? `${asis.horas_manual}h Manual` : 'Sin horario'))
                              : `${payableHours.toFixed(1)}h pagables`}
                          </Badge>
                          {asis.notas && <span className="text-[8px] md:text-[9px] text-muted-foreground italic truncate max-w-full px-1 mt-1">{asis.notas}</span>}
                        </button>
                      </TableCell>
                    );
                  })}
                  <TableCell className="text-center font-black text-sm md:text-lg text-primary sticky right-0 bg-muted/20 z-20 border-l-2 border-border shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                    {getWeeklyTotal(emp.id).toFixed(1)}
                    <span className="block text-[8px] md:text-[9px] text-muted-foreground font-normal">TOTAL</span>
                  </TableCell>
                </TableRow>
              ))}
              {filteredEmpleados.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <span className="text-3xl">👤</span>
                      <p className="font-bold text-sm text-foreground">Sin empleados en este ciclo de pago</p>
                      <p className="text-xs max-w-xs">
                        {empleados.filter(e => e.activo).length === 0
                          ? 'No hay empleados activos. Ve a "Empleados" para agregar uno.'
                          : `Los empleados activos están en el otro ciclo. Cambia entre "Dom-Sab" y "Sab-Vie" arriba.`}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className={cn(
        "flex flex-wrap items-center gap-3 md:gap-4 text-[10px] md:text-xs text-muted-foreground p-3 md:p-4 rounded-lg border transition-colors duration-300",
        isTintedWeek ? "bg-violet-50/60 border-violet-200" : "bg-muted/30 border-border"
      )}>
        <div className="flex items-center gap-1">
          <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-green-500/20 border border-green-500/40" />
          <span>Trabajado</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-blue-500/20 border border-blue-500/40" />
          <span>Descanso</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2.5 h-2.5 md:w-3 md:h-3 rounded-full bg-muted border border-border" />
          <span>Falta</span>
        </div>
        <div className="md:ml-auto flex items-center gap-2 text-muted-foreground w-full md:w-auto mt-2 md:mt-0 pt-2 md:pt-0 border-t md:border-t-0 border-border/40">
          <Info className="h-3 w-3" />
          <span>Las horas visibles y nómina ahora salen del mismo cálculo compartido.</span>
        </div>
      </div>

      <Dialog open={!!editingDay} onOpenChange={(open) => !open && setEditingDay(null)}>
        <DialogContent className="sm:max-w-[425px] !rounded-2xl">
          <DialogHeader>
            <DialogTitle>Registro de Asistencia</DialogTitle>
            {editingDay && editingEmp && (
              <div className="text-sm font-bold text-primary mt-1">
                {editingEmp.nombre} <span className="text-muted-foreground font-normal">| {dayjs(editingDay.fecha).format('dddd, DD de MMMM')}</span>
              </div>
            )}
          </DialogHeader>

          {editingDay && editingAsis && (
            <div className="flex flex-col gap-5 py-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeStatuses.map((status) => {
                  const isSelected = (editingAsis.attendance_status_id || editingAsis.tipo_dia) === status.key;
                  return (
                    <Button
                      key={status.key}
                      variant={isSelected ? 'default' : 'outline'}
                      className={cn("flex flex-col h-auto py-3 px-1 text-xs font-bold transition-all", isSelected && statusButtonTone[status.color])}
                      onClick={() => {
                        handleUpdateFields(editingDay.empId, editingDay.fecha, {
                          tipo_dia: status.key,
                          attendance_status_id: status.key,
                          entrada: status.requires_time ? editingAsis.entrada || '08:00' : null,
                          salida: status.requires_time ? editingAsis.salida || '16:00' : null,
                          horas_manual: status.allows_manual_hours ? editingAsis.horas_manual : null,
                        });
                      }}
                    >
                      <span className="text-sm mb-1">{statusEmoji[status.key] || '•'}</span>
                      {status.label}
                      <span className="text-[9px] font-normal opacity-80 mt-1">{status.requires_time ? 'Horario' : `${status.default_payable_hours}h`}</span>
                    </Button>
                  );
                })}
              </div>

              {getAttendanceStatusByKey(editingAsis.attendance_status_id || editingAsis.tipo_dia, attendanceStatuses).requires_time && (
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/20 rounded-xl border border-border">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold flex items-center gap-1 text-green-700"><Clock className="w-3 h-3" /> Entrada</Label>
                    <Input 
                      type="time" 
                      className="font-bold bg-white"
                      value={editingAsis.entrada || ''} 
                      onChange={(e) => handleUpdate(editingDay.empId, editingDay.fecha, 'entrada', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold flex items-center gap-1 text-red-700"><LogOut className="w-3 h-3" /> Salida</Label>
                    <Input 
                      type="time" 
                      className="font-bold bg-white"
                      value={editingAsis.salida || ''} 
                      onChange={(e) => handleUpdate(editingDay.empId, editingDay.fecha, 'salida', e.target.value)}
                    />
                  </div>
                  <div className="col-span-2 space-y-2 pt-3 border-t border-border mt-1">
                    <div className="flex justify-between items-center">
                      <Label className="text-xs font-bold text-muted-foreground">Horas Manuales (Opcional)</Label>
                      <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                        Total: {getAttendancePayableHours(editingAsis, attendanceStatuses).toFixed(1)}h
                      </Badge>
                    </div>
                    <Input 
                      type="number" step="0.5" 
                      placeholder="Ej. 8.0"
                      className="bg-white font-bold"
                      value={editingAsis.horas_manual ?? ''} 
                      onChange={(e) => handleUpdate(editingDay.empId, editingDay.fecha, 'horas_manual', e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-xs font-bold text-muted-foreground flex items-center gap-1"><Info className="w-3 h-3" /> Notas / Incidencias</Label>
                <Input 
                  placeholder="Añadir un comentario..."
                  className="bg-muted/10 border-dashed"
                  value={editingAsis.notas || ''} 
                  onChange={(e) => handleUpdate(editingDay.empId, editingDay.fecha, 'notas', e.target.value)}
                />
              </div>
            </div>
          )}
          <div className="flex flex-col sm:flex-row justify-between gap-2 pt-2 border-t">
            {editingAsis?.id && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setAttendanceToDelete(editingAsis);
                  setEditingDay(null);
                }}
                className="font-bold text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Eliminar Registro
              </Button>
            )}
            <Button onClick={() => setEditingDay(null)} className="font-bold w-full sm:w-auto">Listo</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!attendanceToDelete} onOpenChange={(open) => !open && setAttendanceToDelete(null)}>
        <DialogContent className="bg-card border-border text-foreground sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirmar Eliminación</DialogTitle>
          </DialogHeader>
          <div className="text-sm text-muted-foreground">
            ¿Estás seguro de eliminar este registro de asistencia? Esta acción no se puede deshacer.
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setAttendanceToDelete(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeleteAttendance}>Eliminar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
