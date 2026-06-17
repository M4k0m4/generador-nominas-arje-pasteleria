import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';
import { Calculator, Save, Download, Printer, ChevronLeft, ChevronRight, Plus, X, CheckCircle2 } from 'lucide-react';
import { formatCurrency, numeroALetras } from '../lib/calculations';
import dayjs from 'dayjs';
import { useAppStore } from '../store/useAppStore';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { getAttendancePayableHours, getAttendanceStatusByKey, getStartOfPayCycle, normalizeAttendanceRecord } from '../lib/attendance';
import { requestExportFileName } from '../lib/export';
import { getGuardMessage, startGuardedAction } from '../lib/requestGuard';
import { Asistencia, PayrollAdjustment } from '../types';

const parseCurrencyInput = (value: string) => {
  const normalized = value.replace(/,/g, '.').trim();
  if (!normalized) return 0;

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getWeekSurfaceTone = (date: dayjs.Dayjs) => {
  const reference = dayjs('2026-01-04');
  const diffWeeks = Math.abs(date.startOf('week').diff(reference, 'week'));
  return diffWeeks % 2 === 0;
};

const EMITTER_STORAGE_KEY = 'arje_receipt_emitter';
const PAYROLL_DRAFTS_STORAGE_KEY = 'arje_payroll_adjustment_drafts';
type ReceiptEmitter = 'DANIEL MATUS' | 'BIANI SANCHEZ';

type PayrollDraft = {
  dias_extra: number;
  extras: Array<Omit<PayrollAdjustment, 'monto'> & { monto: string; draftOnly?: boolean }>;
  discounts: Array<Omit<PayrollAdjustment, 'monto'> & { monto: string; draftOnly?: boolean }>;
};

type PayrollDrafts = Record<string, PayrollDraft>;

const createAdjustmentLine = () => ({
  id: `adj_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  concepto: '',
  monto: '',
});

const isFilledAdjustment = (line: PayrollDraft['extras'][number]) =>
  line.concepto.trim() || parseCurrencyInput(line.monto) > 0;

const compactAdjustmentLines = (lines?: PayrollDraft['extras']) => {
  const filledLines = (lines || []).filter((line) => isFilledAdjustment(line) || line.draftOnly);
  return filledLines.length ? filledLines : [createAdjustmentLine()];
};

const emptyDraft = (): PayrollDraft => ({
  dias_extra: 0,
  extras: compactAdjustmentLines(),
  discounts: compactAdjustmentLines(),
});

const normalizeDraft = (draft?: Partial<PayrollDraft>): PayrollDraft => ({
  dias_extra: Number(draft?.dias_extra || 0),
  extras: compactAdjustmentLines(draft?.extras),
  discounts: compactAdjustmentLines(draft?.discounts),
});

const toAdjustmentPayload = (adjustments: PayrollDraft['extras']): PayrollAdjustment[] =>
  adjustments
    .map((adjustment) => ({
      id: adjustment.id,
      concepto: adjustment.concepto.trim(),
      monto: parseCurrencyInput(adjustment.monto),
    }))
    .filter((adjustment) => adjustment.concepto || adjustment.monto > 0);

export function Payroll() {
  const { empleados, asistencias, attendanceStatuses, nominas, addNomina, updateEmpleado } = useAppStore();
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showReceipts, setShowReceipts] = useState(false);
  const [showConfirmSave, setShowConfirmSave] = useState(false);
  const receiptsRef = React.useRef<HTMLDivElement>(null);

  const selectedWeekStr = `${selectedDate.startOf('week').format('DD/MM/YYYY')} - ${selectedDate.startOf('week').add(6, 'day').format('DD/MM/YYYY')}`;
  const isTintedWeek = getWeekSurfaceTone(selectedDate);

  const [payrollDrafts, setPayrollDrafts] = useState<PayrollDrafts>(() => {
    try {
      const stored = sessionStorage.getItem(PAYROLL_DRAFTS_STORAGE_KEY);
      return stored ? JSON.parse(stored) as PayrollDrafts : {};
    } catch {
      return {};
    }
  });
  const [emitter, setEmitter] = useState<ReceiptEmitter>(() => {
    const stored = sessionStorage.getItem(EMITTER_STORAGE_KEY);
    return stored === 'BIANI SANCHEZ' || stored === 'DANIEL MATUS' ? stored : 'DANIEL MATUS';
  });

  const activeEmployees = useMemo(
    () => empleados.filter((empleado) => empleado.activo && empleado.tipo_contrato !== 'eventual'),
    [empleados]
  );

  const activeEvensuales = useMemo(
    () => empleados.filter((empleado) => empleado.activo && empleado.tipo_contrato === 'eventual'),
    [empleados]
  );

  useEffect(() => {
    sessionStorage.setItem(PAYROLL_DRAFTS_STORAGE_KEY, JSON.stringify(payrollDrafts));
  }, [payrollDrafts]);

  const updateEmitter = (nextEmitter: ReceiptEmitter) => {
    setEmitter(nextEmitter);
    sessionStorage.setItem(EMITTER_STORAGE_KEY, nextEmitter);
  };

  const getDraft = (draftKey: string) => normalizeDraft(payrollDrafts[draftKey]);

  const updateDraft = (draftKey: string, updater: (draft: PayrollDraft) => PayrollDraft) => {
    setPayrollDrafts((prev) => ({
      ...prev,
      [draftKey]: updater(normalizeDraft(prev[draftKey])),
    }));
  };

  const updateAdjustment = (
    draftKey: string,
    kind: 'extras' | 'discounts',
    adjustmentId: string,
    field: 'concepto' | 'monto',
    value: string
  ) => {
    updateDraft(draftKey, (draft) => ({
      ...draft,
      [kind]: draft[kind].map((adjustment) =>
        adjustment.id === adjustmentId ? { ...adjustment, [field]: value, draftOnly: false } : adjustment
      ),
    }));
  };

  const addAdjustment = (draftKey: string, kind: 'extras' | 'discounts') => {
    updateDraft(draftKey, (draft) => ({
      ...draft,
      [kind]: [...draft[kind], { ...createAdjustmentLine(), draftOnly: true }],
    }));
  };

  const removeAdjustment = (draftKey: string, kind: 'extras' | 'discounts', adjustmentId: string) => {
    updateDraft(draftKey, (draft) => {
      const nextLines = draft[kind].filter((adjustment) => adjustment.id !== adjustmentId);
      return {
        ...draft,
        [kind]: compactAdjustmentLines(nextLines),
      };
    });
  };

  const payrollData = useMemo(() => activeEmployees.map((emp, employeeIndex) => {
    const employeeCycle = emp.dia_pago === 'viernes' ? 'viernes' : 'sabado';
    const employeeStartOfWeek = getStartOfPayCycle(selectedDate, employeeCycle);
    const employeeEndOfWeek = employeeStartOfWeek.add(6, 'day');
    const employeeWeekStr = `${employeeStartOfWeek.format('DD/MM/YYYY')} - ${employeeEndOfWeek.format('DD/MM/YYYY')}`;
    const draftKey = `${emp.id}__${employeeStartOfWeek.format('YYYY-MM-DD')}__${employeeCycle}`;
    const draft = getDraft(draftKey);
    const weekDays = Array.from({ length: 7 }, (_, index) => employeeStartOfWeek.add(index, 'day'));

    // Calculate total hours for the week for this employee
    const empAsis: Asistencia[] = asistencias
      .filter(a => a.empleado_id === emp.id)
      .filter((attendance) => attendance.fecha >= employeeStartOfWeek.format('YYYY-MM-DD') && attendance.fecha <= employeeEndOfWeek.format('YYYY-MM-DD'))
      .map((attendance) => normalizeAttendanceRecord(attendance, attendanceStatuses));
    const totalHoras = empAsis.reduce((acc, curr) => acc + getAttendancePayableHours(curr, attendanceStatuses), 0);
    const attendanceByDate = new Map<string, Asistencia>(
      empAsis.map((asistencia) => [asistencia.fecha, asistencia])
    );
    const dailyBreakdown = weekDays.map((day) => {
      const fecha = day.format('YYYY-MM-DD');
      const asistencia = attendanceByDate.get(fecha);
      const status = asistencia ? getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia, attendanceStatuses) : null;
      const payableHours = asistencia ? getAttendancePayableHours(asistencia, attendanceStatuses) : 0;

      let scheduleLabel = '--';
      let hoursLabel = '--';

      if (asistencia && status && !status.requires_time) {
        scheduleLabel = status.label;
        hoursLabel = `${payableHours.toFixed(1)} h`;
      } else if (asistencia && status?.requires_time) {
        const hasSchedule = asistencia.entrada && asistencia.salida;
        scheduleLabel = hasSchedule ? `${asistencia.entrada} - ${asistencia.salida}` : '--';
        hoursLabel = `${payableHours.toFixed(1)} h`;
      }

      return {
        dayLabel: day.format('ddd DD/MM'),
        scheduleLabel,
        hoursLabel,
      };
    });
    
    const diasExtra = draft.dias_extra || 0;
    const extraAdjustments = toAdjustmentPayload(draft.extras);
    const discountAdjustments = toAdjustmentPayload(draft.discounts);
    const montoExtra = extraAdjustments.reduce((sum, adjustment) => sum + adjustment.monto, 0);
    const descuento = discountAdjustments.reduce((sum, adjustment) => sum + adjustment.monto, 0);
    const conceptoExtra = extraAdjustments.map((adjustment) => adjustment.concepto).filter(Boolean).join(', ');
    const conceptoDescuento = discountAdjustments.map((adjustment) => adjustment.concepto).filter(Boolean).join(', ');
    
    // Base pay + extra amount - discount
    const basePay = totalHoras * (emp.salario_hora || 0);
    const totalPago = basePay + montoExtra - descuento;
    
    return {
      id: emp.id,
      draftKey,
      receiptFolio: `ARJ-${selectedDate.format('YYYYMMDD')}-${String(employeeIndex + 1).padStart(3, '0')}`,
      nombre: emp.nombre,
      horas: totalHoras,
      salario_hora: emp.salario_hora || 0,
      total: totalPago,
      dia_pago: emp.dia_pago || 'sabado',
      cycle: employeeCycle,
      weekRange: employeeWeekStr,
      dias_extra: diasExtra,
      monto_extra: montoExtra,
      concepto_extra: conceptoExtra,
      descuento: descuento,
      concepto_descuento: conceptoDescuento,
      extra_adjustments: extraAdjustments,
      discount_adjustments: discountAdjustments,
      draft,
      asistencias: empAsis,
      dailyBreakdown,
      puesto: emp.puesto,
      codigo_empleado: emp.codigo_empleado
    };
  }), [
    activeEmployees,
    asistencias,
    attendanceStatuses,
    payrollDrafts,
    selectedDate,
  ]);

  // ── EVENTUALES: suma TODAS sus horas en asistencias sin importar semana ──
  const eventualPayrollData = useMemo(() => activeEvensuales.map((emp, employeeIndex) => {
    const draftKey = `eventual__${emp.id}`;
    const draft = getDraft(draftKey);

    const empAsis: Asistencia[] = asistencias
      .filter(a => a.empleado_id === emp.id)
      .map(a => normalizeAttendanceRecord(a, attendanceStatuses));

    const totalHoras = empAsis.reduce((acc, curr) => acc + getAttendancePayableHours(curr, attendanceStatuses), 0);

    // Rango de fechas real trabajadas
    const fechas = empAsis.map(a => a.fecha).sort();
    const rangeLabel = fechas.length
      ? `${dayjs(fechas[0]).format('DD/MM/YYYY')} - ${dayjs(fechas[fechas.length - 1]).format('DD/MM/YYYY')}`
      : 'Sin asistencias';

    const extraAdjustments = toAdjustmentPayload(draft.extras);
    const discountAdjustments = toAdjustmentPayload(draft.discounts);
    const montoExtra = extraAdjustments.reduce((sum, a) => sum + a.monto, 0);
    const descuento = discountAdjustments.reduce((sum, a) => sum + a.monto, 0);
    const conceptoExtra = extraAdjustments.map(a => a.concepto).filter(Boolean).join(', ');
    const conceptoDescuento = discountAdjustments.map(a => a.concepto).filter(Boolean).join(', ');

    const basePay = totalHoras * (emp.salario_hora || 0);
    const totalPago = basePay + montoExtra - descuento;

    return {
      id: emp.id,
      draftKey,
      receiptFolio: `ARJ-EVT-${dayjs().format('YYYYMMDD')}-${String(employeeIndex + 1).padStart(3, '0')}`,
      nombre: emp.nombre,
      horas: totalHoras,
      salario_hora: emp.salario_hora || 0,
      total: totalPago,
      dia_pago: 'eventual' as const,
      cycle: 'eventual' as const,
      weekRange: rangeLabel,
      dias_extra: 0,
      monto_extra: montoExtra,
      concepto_extra: conceptoExtra,
      descuento,
      concepto_descuento: conceptoDescuento,
      extra_adjustments: extraAdjustments,
      discount_adjustments: discountAdjustments,
      draft,
      asistencias: empAsis,
      dailyBreakdown: [],
      puesto: emp.puesto,
      codigo_empleado: emp.codigo_empleado,
    };
  }), [activeEvensuales, asistencias, attendanceStatuses, payrollDrafts]);

  const totalEventuales = useMemo(
    () => eventualPayrollData.reduce((sum, item) => sum + item.total, 0),
    [eventualPayrollData]
  );

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = (data: typeof payrollData) => {
    if (selectedIds.size === data.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data.map(p => p.id)));
    }
  };

  const selectedPayroll = useMemo(
    () => payrollData.filter((p) => selectedIds.has(p.id)),
    [payrollData, selectedIds]
  );
  const totalPayroll = useMemo(
    () => payrollData.reduce((acc, curr) => acc + curr.total, 0),
    [payrollData]
  );
  const groupSabado = useMemo(
    () => payrollData.filter((item) => item.cycle === 'sabado'),
    [payrollData]
  );
  const groupViernes = useMemo(
    () => payrollData.filter((item) => item.cycle === 'viernes'),
    [payrollData]
  );
  const totalSabado = useMemo(
    () => groupSabado.reduce((sum, item) => sum + item.total, 0),
    [groupSabado]
  );
  const totalViernes = useMemo(
    () => groupViernes.reduce((sum, item) => sum + item.total, 0),
    [groupViernes]
  );
  const saturdayRange = getStartOfPayCycle(selectedDate, 'sabado');
  const fridayRange = getStartOfPayCycle(selectedDate, 'viernes');
  const saturdayWeekStr = `${saturdayRange.format('DD/MM/YYYY')} - ${saturdayRange.add(6, 'day').format('DD/MM/YYYY')}`;
  const fridayWeekStr = `${fridayRange.format('DD/MM/YYYY')} - ${fridayRange.add(6, 'day').format('DD/MM/YYYY')}`;

  const savedPayrollStatus = useMemo(() => {
    const savedSaturdayIds = new Set(
      nominas
        .filter((nomina) => nomina.semana === saturdayWeekStr)
        .map((nomina) => nomina.empleado_id)
    );
    const savedFridayIds = new Set(
      nominas
        .filter((nomina) => nomina.semana === fridayWeekStr)
        .map((nomina) => nomina.empleado_id)
    );
    const sabadoSaved = groupSabado.filter((item) => savedSaturdayIds.has(item.id)).length;
    const viernesSaved = groupViernes.filter((item) => savedFridayIds.has(item.id)).length;
    const totalExpected = groupSabado.length + groupViernes.length;
    const allSaved =
      totalExpected > 0 &&
      (groupSabado.length === 0 || sabadoSaved >= groupSabado.length) &&
      (groupViernes.length === 0 || viernesSaved >= groupViernes.length);

    return {
      sabadoSaved,
      viernesSaved,
      totalExpected,
      allSaved,
    };
  }, [fridayWeekStr, groupSabado, groupViernes, nominas, saturdayWeekStr]);

  const renderSaveStatusBox = (label: string, saved: number, expected: number) => {
    const hasSaved = saved > 0;
    const isComplete = expected > 0 && saved >= expected;

    return (
      <div className={cn(
        "rounded-lg border px-3 py-2 transition-colors",
        isComplete
          ? "border-green-300 bg-green-50 text-green-800"
          : hasSaved
            ? "border-green-200 bg-green-50/70 text-green-700"
            : "border-border bg-muted/30 text-muted-foreground"
      )}>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-black uppercase tracking-wider">{label}</p>
          {isComplete && <CheckCircle2 className="h-3.5 w-3.5" />}
        </div>
        <p className="mt-1 text-sm font-black">
          {saved}/{expected}
        </p>
        <p className="text-[9px] font-bold uppercase opacity-70">
          {isComplete ? 'Guardadas' : hasSaved ? 'En progreso' : 'Sin guardar'}
        </p>
      </div>
    );
  };

  const renderPayrollTable = ({ data, title, subtitle, total }: { data: typeof payrollData, title: string, subtitle: string, total: number }) => (
    <Card className={cn(
      "border-border text-foreground overflow-hidden shadow-lg transition-colors duration-300",
      isTintedWeek ? "bg-violet-50/65" : "bg-card"
    )}>
      <CardHeader className={cn(
        "border-b-2 border-primary/20 py-4 transition-colors duration-300",
        isTintedWeek ? "bg-violet-100/60" : "bg-primary/5"
      )}>
        <CardTitle className="text-lg font-black flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-6 h-6 rounded bg-primary/20">
              <input 
                type="checkbox" 
                checked={data.length > 0 && data.every(item => selectedIds.has(item.id))}
                onChange={() => toggleSelectAll(data)}
                className="w-4 h-4 rounded border-primary text-primary focus:ring-primary cursor-pointer"
              />
            </div>
            <div className="flex flex-col">
              <span className="text-primary tracking-tight">{title}</span>
              <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">{subtitle}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-bold">
              {data.length} Empleados
            </Badge>
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 font-black">
              {formatCurrency(total)}
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <div className="overflow-x-auto">
        <Table>
              <TableHeader className="bg-muted/80">
              <TableRow className="border-b-2 border-border hover:bg-transparent">
                <TableHead className="w-10 md:w-12 border-r border-border/60"></TableHead>
                <TableHead className={cn(
                  "text-primary font-bold border-r border-border shadow-[1px_0_2px_rgba(0,0,0,0.05)] min-w-[84px] md:min-w-[144px] sticky left-0 z-20",
                  isTintedWeek ? "bg-violet-100/70" : "bg-muted"
                )}>Empleado</TableHead>
                <TableHead className="text-primary font-bold text-center border-r border-border/60 bg-muted/20 min-w-[70px]">Horas</TableHead>
                <TableHead className="text-primary font-bold text-center border-r border-border/60 bg-green-50/30 min-w-[70px]">Días Extra</TableHead>
                <TableHead className="text-primary font-bold text-center border-r border-border/60 bg-green-50/50 min-w-[180px]">Ajuste Extra</TableHead>
                <TableHead className="text-primary font-bold text-center border-r border-border/60 bg-red-50/30 min-w-[180px]">Ajuste (-)</TableHead>
                <TableHead className="text-primary font-black text-center bg-primary/5 min-w-[120px]">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item, idx) => (
                <TableRow key={item.id} className={cn(
                  "border-b border-border transition-colors hover:bg-muted/30",
                  idx % 2 === 0 ? "bg-background" : "bg-muted/5"
                )}>
                  <TableCell className="border-r border-border/40 text-center">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      className="w-4 h-4 rounded border-border bg-background cursor-pointer accent-primary"
                    />
                  </TableCell>
                  <TableCell className={cn(
                    "font-bold border-r border-border shadow-[1px_0_2px_rgba(0,0,0,0.02)] sticky left-0 z-10",
                    idx % 2 === 0 ? (isTintedWeek ? "bg-violet-50/65" : "bg-background") : (isTintedWeek ? "bg-violet-100/30" : "bg-muted/5")
                  )}>
                    <div className="flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-black shrink-0">
                        {item.nombre.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] md:text-sm block leading-tight truncate max-w-[68px] md:max-w-[118px]">{item.nombre}</span>
                        <span className="text-[8px] md:text-[10px] font-mono text-muted-foreground">{formatCurrency(item.salario_hora)}/hr</span>
                      </div>
                    </div>
                  </TableCell>
              <TableCell className="font-black text-center border-r border-border/40 bg-muted/20 text-sm">
                {item.horas.toFixed(1)} <span className="text-[10px] font-normal text-muted-foreground uppercase">hrs</span>
              </TableCell>
              <TableCell className="bg-green-50/10 border-r border-border/40 text-center">
                <input 
                  type="number" 
                  min="0"
                  value={item.dias_extra}
                  onChange={(e) => updateDraft(item.draftKey, (draft) => ({ ...draft, dias_extra: Number(e.target.value) }))}
                  className="w-14 bg-white border-2 border-green-100 rounded-md px-2 py-1 text-xs font-bold text-center focus:border-green-400 outline-none"
                />
              </TableCell>
              <TableCell className="bg-green-50/20 border-r border-border/40 text-center">
                <div className="flex flex-col gap-1 items-center py-1">
                  {item.draft.extras.map((adjustment) => (
                    <div key={adjustment.id} className="flex items-center gap-1">
                      <input
                        type="text"
                        placeholder="Concepto"
                        value={adjustment.concepto}
                        onChange={(e) => updateAdjustment(item.draftKey, 'extras', adjustment.id, 'concepto', e.target.value)}
                        className="w-28 bg-white border border-green-200 rounded-md px-2 py-1 text-[11px] text-center focus:border-green-500 outline-none"
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={adjustment.monto}
                        onChange={(e) => updateAdjustment(item.draftKey, 'extras', adjustment.id, 'monto', e.target.value)}
                        className="w-16 bg-white border border-green-200 rounded-md px-2 py-1 text-xs font-bold text-center focus:border-green-500 outline-none text-green-700"
                      />
                      {(isFilledAdjustment(adjustment) || item.draft.extras.length > 1) && (
                        <button
                          type="button"
                          onClick={() => removeAdjustment(item.draftKey, 'extras', adjustment.id)}
                          className="h-6 w-6 rounded-md border border-green-100 bg-white text-green-700 inline-flex items-center justify-center hover:bg-green-50"
                          title="Quitar ajuste"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addAdjustment(item.draftKey, 'extras')}
                    className="mt-0.5 h-7 px-3 rounded-md border border-green-300 bg-green-50 text-[10px] font-black text-green-700 inline-flex items-center gap-1 hover:bg-green-100"
                  >
                    <Plus className="h-3 w-3" /> Otro concepto
                  </button>
                </div>
              </TableCell>
              <TableCell className="bg-red-50/10 border-r border-border/40 text-center">
                <div className="flex flex-col gap-1 items-center py-1">
                  {item.draft.discounts.map((adjustment) => (
                    <div key={adjustment.id} className="flex items-center gap-1">
                      <input
                        type="text"
                        placeholder="Concepto"
                        value={adjustment.concepto}
                        onChange={(e) => updateAdjustment(item.draftKey, 'discounts', adjustment.id, 'concepto', e.target.value)}
                        className="w-28 bg-white border border-red-200 rounded-md px-2 py-1 text-[11px] text-center focus:border-red-400 outline-none"
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={adjustment.monto}
                        onChange={(e) => updateAdjustment(item.draftKey, 'discounts', adjustment.id, 'monto', e.target.value)}
                        className="w-16 bg-white border border-red-100 rounded-md px-2 py-1 text-xs font-bold text-center focus:border-red-400 outline-none text-red-600"
                      />
                      {(isFilledAdjustment(adjustment) || item.draft.discounts.length > 1) && (
                        <button
                          type="button"
                          onClick={() => removeAdjustment(item.draftKey, 'discounts', adjustment.id)}
                          className="h-6 w-6 rounded-md border border-red-100 bg-white text-red-600 inline-flex items-center justify-center hover:bg-red-50"
                          title="Quitar descuento"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addAdjustment(item.draftKey, 'discounts')}
                    className="mt-0.5 h-7 px-3 rounded-md border border-red-300 bg-red-50 text-[10px] font-black text-red-600 inline-flex items-center gap-1 hover:bg-red-100"
                  >
                    <Plus className="h-3 w-3" /> Otro concepto
                  </button>
                </div>
              </TableCell>
              <TableCell className="font-black text-center bg-primary/10 text-primary text-base">
                {formatCurrency(item.total)}
              </TableCell>
            </TableRow>
          ))}
          {data.length === 0 && (
            <TableRow>
              <TableCell colSpan={7} className="text-center py-12 text-muted-foreground italic">
                No hay empleados registrados en este grupo de pago.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  </Card>
);

  const handleSavePayroll = () => {
    if (selectedPayroll.length === 0) {
      toast.error('Selecciona al menos un empleado para guardar la nómina');
      return;
    }

    const guard = startGuardedAction('payroll:save', { cooldownMs: 5000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    try {
      selectedPayroll.forEach((p) => {
        addNomina({
          empleado_id: p.id,
          semana: p.weekRange,
          horas: p.horas,
          pago_total: p.total,
          dias_extra: p.dias_extra,
          monto_extra: p.monto_extra,
          concepto_extra: p.concepto_extra,
          descuento: p.descuento,
          concepto_descuento: p.concepto_descuento,
          ajustes_extra: p.extra_adjustments,
          ajustes_descuento: p.discount_adjustments,
        });
      });
      setPayrollDrafts((prev) => {
        const next = { ...prev };
        selectedPayroll.forEach((p) => {
          delete next[p.draftKey];
        });
        return next;
      });
      const savedSabado = selectedPayroll.filter((p) => p.cycle === 'sabado').length;
      const savedViernes = selectedPayroll.filter((p) => p.cycle === 'viernes').length;
      const detail = [
        savedSabado ? `${savedSabado} sábado` : '',
        savedViernes ? `${savedViernes} viernes` : '',
      ].filter(Boolean).join(', ');
      toast.success(`Nómina guardada: ${detail || `${selectedPayroll.length} empleado${selectedPayroll.length === 1 ? '' : 's'}`}`);
    } catch (err) {
      console.error(err);
      toast.error('No se pudo guardar la nómina');
    } finally {
      guard.finish();
    }
  };

  const handleLiquidarEventual = (item: (typeof eventualPayrollData)[number]) => {
    const guard = startGuardedAction(`payroll:liquidar:${item.id}`, { cooldownMs: 3000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }
    try {
      addNomina({
        empleado_id: item.id,
        semana: item.weekRange,
        horas: item.horas,
        pago_total: item.total,
        dias_extra: 0,
        monto_extra: item.monto_extra,
        concepto_extra: item.concepto_extra,
        descuento: item.descuento,
        concepto_descuento: item.concepto_descuento,
        ajustes_extra: item.extra_adjustments,
        ajustes_descuento: item.discount_adjustments,
        notas: `Liquidación eventual — ${item.weekRange}`,
      });
      setPayrollDrafts((prev) => {
        const next = { ...prev };
        delete next[item.draftKey];
        return next;
      });
      updateEmpleado(item.id, { activo: false });
      toast.success(`✅ ${item.nombre} liquidado y dado de baja del sistema`);
    } catch (err) {
      console.error(err);
      toast.error('No se pudo liquidar al eventual');
    } finally {
      guard.finish();
    }
  };

  const handleExportReceipts = async () => {
    if (selectedIds.size === 0) {
      toast.error('Selecciona al menos un empleado');
      return;
    }
    setShowReceipts(true);
  };

  const renderReceiptCanvas = async (element: HTMLElement) => {
    return html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      allowTaint: true,
    });
  };

  const downloadReceiptsPDF = async () => {
    if (!receiptsRef.current) return;

    const guard = startGuardedAction('payroll:export-receipts-pdf', { cooldownMs: 5000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }
    
    const loadingToast = toast.loading('Generando PDF...');
    try {
      const fileName = requestExportFileName(`Recibos_Nomina_${selectedDate.format('YYYY-MM-DD')}_Arje.pdf`);
      if (!fileName) {
        toast.dismiss(loadingToast);
        return;
      }

      // Small delay to ensure all content is rendered correctly
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const pdf = new jsPDF('p', 'mm', 'a4', true); // Added compress=true
      const imgWidth = 210;
      const receiptHeight = 148.5;

      const items = receiptsRef.current.querySelectorAll(':scope > div');
      
      for (let i = 0; i < selectedPayroll.length; i++) {
        const el = items[i] as HTMLElement;
        if (!el) continue;

        const canvas = await renderReceiptCanvas(el);
        
        const imgData = canvas.toDataURL('image/jpeg', 0.85);
        
        const positionOnPage = i % 2; // 0 for top, 1 for bottom
        
        if (i > 0 && positionOnPage === 0) {
          pdf.addPage();
        }
        
        const yPos = positionOnPage * receiptHeight;
        pdf.addImage(imgData, 'JPEG', 0, yPos, imgWidth, receiptHeight);
      }
      
      pdf.save(fileName);
      toast.dismiss(loadingToast);
      toast.success('PDF generado con éxito');
      setShowReceipts(false);
    } catch (err) {
      console.error('Error generating PDF:', err);
      toast.dismiss(loadingToast);
      toast.error('Error tecnico al generar el PDF. Verifica los permisos.');
    } finally {
      guard.finish();
    }
  };

  const downloadReceiptsPNG = async () => {
    if (!receiptsRef.current) return;

    const guard = startGuardedAction('payroll:export-receipts-png', { cooldownMs: 5000 });
    if (!guard.ok) {
      toast.error(getGuardMessage(guard.reason));
      return;
    }

    const loadingToast = toast.loading('Generando PNG...');
    try {
      const defaultBaseName =
        selectedIds.size === 1
          ? `Recibo_${payrollData.find((p) => selectedIds.has(p.id))?.nombre || 'Nomina'}_${selectedDate.format('YYYY-MM-DD')}.png`
          : `Recibos_Nomina_${selectedDate.format('YYYY-MM-DD')}.png`;
      const requestedFileName = requestExportFileName(defaultBaseName);
      if (!requestedFileName) {
        toast.dismiss(loadingToast);
        return;
      }

      await new Promise(resolve => setTimeout(resolve, 500));

      const items = receiptsRef.current.querySelectorAll(':scope > div');
      const fileExtension = requestedFileName.toLowerCase().endsWith('.png') ? '.png' : '';
      const baseName = requestedFileName.slice(0, requestedFileName.length - fileExtension.length);

      for (let i = 0; i < selectedPayroll.length; i++) {
        const payrollItem = selectedPayroll[i];
        const el = items[i] as HTMLElement;
        if (!el || !payrollItem) continue;

        const canvas = await renderReceiptCanvas(el);
        const imageUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        const safeName = payrollItem.nombre
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-zA-Z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '');

        link.href = imageUrl;
        const numberedSuffix =
          selectedPayroll.length > 1 ? `_${String(i + 1).padStart(2, '0')}_${safeName || payrollItem.id}` : '';
        link.download = `${baseName}${numberedSuffix}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      toast.dismiss(loadingToast);
      toast.success(
        selectedPayroll.length === 1
          ? 'PNG generado con éxito'
          : `Se descargaron ${selectedPayroll.length} recibos en PNG`
      );
    } catch (err) {
      console.error('Error generating PNG:', err);
      toast.dismiss(loadingToast);
      toast.error('Error tecnico al generar el PNG. Verifica los permisos.');
    } finally {
      guard.finish();
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-primary">Nómina</h2>
          <p className="text-sm text-muted-foreground">Puedes seleccionar y generar recibos de viernes y sábado en la misma tanda.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
          <Button variant="outline" onClick={handleExportReceipts} className="border-border text-foreground hover:bg-muted font-bold flex-1 lg:flex-none">
            <Printer className="mr-2 h-4 w-4" /> Recibos ({selectedIds.size})
          </Button>
          <Button onClick={() => setShowConfirmSave(true)} className="bg-primary text-primary-foreground hover:opacity-90 font-bold flex-1 lg:flex-none">
            <Save className="mr-2 h-4 w-4" /> Guardar Nómina
          </Button>
        </div>
      </header>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        <Card className={cn(
          "border-border text-foreground transition-colors duration-300",
          isTintedWeek ? "bg-violet-50/65" : "bg-card"
        )}>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider opacity-60">Total a Pagar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl md:text-3xl font-black text-primary">{formatCurrency(totalPayroll)}</div>
            <p className="text-[10px] text-muted-foreground mt-1 bg-primary/5 inline-block px-2 py-0.5 rounded border border-primary/10">
              Periodo: {selectedWeekStr}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {renderSaveStatusBox('Sábado', savedPayrollStatus.sabadoSaved, groupSabado.length)}
              {renderSaveStatusBox('Viernes', savedPayrollStatus.viernesSaved, groupViernes.length)}
            </div>
            <div className={cn(
              "mt-3 rounded-lg border px-3 py-2 text-[10px] font-black uppercase tracking-wider transition-colors",
              savedPayrollStatus.allSaved
                ? "border-green-300 bg-green-50 text-green-800"
                : "border-border bg-muted/20 text-muted-foreground"
            )}>
              <div className="flex items-center gap-2">
                {savedPayrollStatus.allSaved && <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>
                  {savedPayrollStatus.allSaved
                    ? 'Semana completa guardada'
                    : 'Semana pendiente por completar'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className={cn(
          "border-border text-foreground md:col-span-1 lg:col-span-2 transition-colors duration-300",
          isTintedWeek ? "bg-violet-50/65" : "bg-card"
        )}>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider opacity-60">Control de Periodo</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row flex-wrap items-center gap-4">
            <div className={cn(
              "flex items-center gap-2 p-2 rounded-lg w-full sm:w-auto text-[10px] font-black uppercase tracking-[0.16em] transition-colors duration-300",
              isTintedWeek ? "bg-violet-100/70 text-violet-900" : "bg-muted text-foreground"
            )}>
              <span>Dom-Sab: {saturdayRange.format('DD/MM')} - {saturdayRange.add(6, 'day').format('DD/MM')}</span>
              <span className="opacity-40">|</span>
              <span>Sab-Vie: {fridayRange.format('DD/MM')} - {fridayRange.add(6, 'day').format('DD/MM')}</span>
            </div>

            <div className={cn(
              "flex items-center gap-2 border p-1 rounded-lg w-full sm:w-auto justify-between transition-all duration-300",
              isTintedWeek ? "border-violet-300 bg-violet-100/60 shadow-[0_0_0_1px_rgba(139,92,246,0.08)]" : "border-border bg-background"
            )}>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDate(dayjs())}
                className="text-[10px] h-8 px-2 font-black uppercase tracking-wide"
              >
                Hoy
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setSelectedDate(selectedDate.subtract(1, 'week'))} className="h-8 w-8">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-[11px] font-black min-w-[120px] text-center">{selectedWeekStr}</span>
              <Button variant="ghost" size="icon" onClick={() => setSelectedDate(selectedDate.add(1, 'week'))} className="h-8 w-8">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="w-full sm:w-auto text-[11px] font-bold text-muted-foreground flex items-center">
              <Calculator className="w-3.5 h-3.5 mr-2" /> Los cálculos se actualizan automáticamente por grupo de pago
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        {groupViernes.length > 0 && renderPayrollTable({
          data: groupViernes,
          title: 'Nómina Viernes',
          subtitle: `Ciclo Sab - Vie | ${fridayRange.format('DD/MM/YYYY')} - ${fridayRange.add(6, 'day').format('DD/MM/YYYY')}`,
          total: totalViernes,
        })}
        {groupSabado.length > 0 && renderPayrollTable({
          data: groupSabado,
          title: 'Nómina Sábado',
          subtitle: `Ciclo Dom - Sab | ${saturdayRange.format('DD/MM/YYYY')} - ${saturdayRange.add(6, 'day').format('DD/MM/YYYY')}`,
          total: totalSabado,
        })}

        {/* ── SECCIÓN: Eventuales ── */}
        {eventualPayrollData.length > 0 && (
          <Card className="border-orange-200 bg-orange-50/40 overflow-hidden shadow-lg">
            <CardHeader className="border-b-2 border-orange-200 py-4 bg-orange-100/60">
              <CardTitle className="text-lg font-black flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-orange-700">⚡ Eventuales</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-orange-500">
                    Periodo libre — liquidar al terminar
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-300 font-bold">
                    {eventualPayrollData.length} Eventual{eventualPayrollData.length !== 1 ? 'es' : ''}
                  </Badge>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 font-black">
                    {formatCurrency(totalEventuales)}
                  </Badge>
                </div>
              </CardTitle>
            </CardHeader>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-orange-100/40">
                  <TableRow className="border-b-2 border-orange-200 hover:bg-transparent">
                    <TableHead className="text-orange-800 font-bold min-w-[140px]">Eventual</TableHead>
                    <TableHead className="text-orange-800 font-bold text-center min-w-[80px]">Horas</TableHead>
                    <TableHead className="text-orange-800 font-bold text-center min-w-[180px]">Ajuste Extra</TableHead>
                    <TableHead className="text-orange-800 font-bold text-center min-w-[180px]">Descuento</TableHead>
                    <TableHead className="text-orange-800 font-black text-center min-w-[120px]">Total</TableHead>
                    <TableHead className="text-orange-800 font-black text-center min-w-[130px]">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eventualPayrollData.map((item) => (
                    <TableRow key={item.id} className="border-b border-orange-100 hover:bg-orange-50/60">
                      <TableCell className="font-bold">
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center gap-1.5">
                            <div className="w-6 h-6 rounded-full bg-orange-200 text-orange-800 flex items-center justify-center text-[10px] font-black border border-orange-300 shrink-0">
                              {item.nombre.charAt(0)}
                            </div>
                            <span className="text-sm">{item.nombre}</span>
                          </div>
                          <span className="text-[9px] text-orange-600 font-bold pl-7.5">{item.weekRange}</span>
                          <span className="text-[9px] text-muted-foreground pl-7.5">{formatCurrency(item.salario_hora)}/hr</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-black text-center text-sm">
                        {item.horas.toFixed(1)} <span className="text-[10px] font-normal text-muted-foreground">hrs</span>
                      </TableCell>
                      <TableCell className="bg-green-50/20 text-center">
                        <div className="flex flex-col gap-1 items-center py-1">
                          {item.draft.extras.map((adj) => (
                            <div key={adj.id} className="flex items-center gap-1">
                              <input
                                type="text" placeholder="Concepto" value={adj.concepto}
                                onChange={(e) => updateAdjustment(item.draftKey, 'extras', adj.id, 'concepto', e.target.value)}
                                className="w-24 bg-white border border-green-200 rounded-md px-2 py-1 text-[11px] text-center focus:border-green-500 outline-none"
                              />
                              <input
                                type="text" inputMode="decimal" placeholder="0.00" value={adj.monto}
                                onChange={(e) => updateAdjustment(item.draftKey, 'extras', adj.id, 'monto', e.target.value)}
                                className="w-14 bg-white border border-green-200 rounded-md px-2 py-1 text-xs font-bold text-center focus:border-green-500 outline-none text-green-700"
                              />
                            </div>
                          ))}
                          <button type="button" onClick={() => addAdjustment(item.draftKey, 'extras')}
                            className="mt-0.5 h-6 px-2 rounded-md border border-green-300 bg-green-50 text-[10px] font-black text-green-700 inline-flex items-center gap-1 hover:bg-green-100">
                            <Plus className="h-3 w-3" /> Agregar
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="bg-red-50/10 text-center">
                        <div className="flex flex-col gap-1 items-center py-1">
                          {item.draft.discounts.map((adj) => (
                            <div key={adj.id} className="flex items-center gap-1">
                              <input
                                type="text" placeholder="Concepto" value={adj.concepto}
                                onChange={(e) => updateAdjustment(item.draftKey, 'discounts', adj.id, 'concepto', e.target.value)}
                                className="w-24 bg-white border border-red-200 rounded-md px-2 py-1 text-[11px] text-center focus:border-red-400 outline-none"
                              />
                              <input
                                type="text" inputMode="decimal" placeholder="0.00" value={adj.monto}
                                onChange={(e) => updateAdjustment(item.draftKey, 'discounts', adj.id, 'monto', e.target.value)}
                                className="w-14 bg-white border border-red-100 rounded-md px-2 py-1 text-xs font-bold text-center focus:border-red-400 outline-none text-red-600"
                              />
                            </div>
                          ))}
                          <button type="button" onClick={() => addAdjustment(item.draftKey, 'discounts')}
                            className="mt-0.5 h-6 px-2 rounded-md border border-red-300 bg-red-50 text-[10px] font-black text-red-600 inline-flex items-center gap-1 hover:bg-red-100">
                            <Plus className="h-3 w-3" /> Agregar
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="font-black text-center text-base text-orange-700 bg-orange-50/40">
                        {formatCurrency(item.total)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          size="sm"
                          onClick={() => handleLiquidarEventual(item)}
                          className="bg-orange-600 hover:bg-orange-700 text-white font-black text-[11px] h-8 px-3 shadow-sm"
                        >
                          🏁 Liquidar
                        </Button>
                        <p className="text-[8px] text-muted-foreground mt-1">Paga y da de baja</p>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}
      </div>


      {/* Receipts Preview Modal */}
      <Dialog open={showReceipts} onOpenChange={setShowReceipts}>
        <DialogContent 
          className="!max-w-[calc(100vw-20px)] !w-fit lg:!min-w-[220mm] max-h-[95vh] overflow-y-auto bg-zinc-50 border-border p-0 flex flex-col sm:!max-w-[95vw]"
        >
          <DialogHeader className="flex flex-col sm:flex-row sm:items-center justify-between border-b bg-white p-4 md:p-6 sticky top-0 z-10 gap-4">
            <div>
              <DialogTitle className="text-lg md:text-xl font-bold">Generar Recibos</DialogTitle>
              <div className="flex gap-4 mt-2">
                <label className="text-[10px] md:text-xs flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="emitter" 
                    className="accent-primary"
                    checked={emitter === 'DANIEL MATUS'} 
                    onChange={() => updateEmitter('DANIEL MATUS')}
                  /> Daniel Matus
                </label>
                <label className="text-[10px] md:text-xs flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="emitter" 
                    className="accent-primary"
                    checked={emitter === 'BIANI SANCHEZ'} 
                    onChange={() => updateEmitter('BIANI SANCHEZ')}
                  /> Biani Sanchez
                </label>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={downloadReceiptsPNG} variant="outline" className="h-10 md:h-12 px-4 md:px-6 font-black">
                <Download className="mr-2 h-4 w-4 md:h-5 md:w-5" /> DESCARGAR PNG
              </Button>
              <Button onClick={downloadReceiptsPDF} className="bg-primary text-primary-foreground h-10 md:h-12 px-4 md:px-8 font-black">
                <Download className="mr-2 h-4 w-4 md:h-5 md:w-5" /> DESCARGAR PDF
              </Button>
            </div>
          </DialogHeader>
          
          <div className="py-4 md:py-8 px-2 md:px-4 flex flex-col items-center bg-zinc-200 min-h-screen">
            <div className="w-full max-w-full overflow-x-auto pb-10 flex flex-col items-center">
              <div 
                ref={receiptsRef} 
                className="flex flex-col gap-0 origin-top scale-[0.6] sm:scale-75 md:scale-90 lg:scale-100" 
                style={{ 
                  width: '210mm', 
                  backgroundColor: '#ffffff',
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)' 
                }}
              >
                {selectedPayroll.map((p, idx) => (
                  <div key={p.id} 
                       style={{ 
                         width: '210mm', 
                         height: '148.5mm', 
                         padding: '9mm 10mm', 
                         display: 'flex', 
                         flexDirection: 'column',
                         fontSize: '8.5pt',
                         color: '#000',
                         backgroundColor: '#ffffff',
                         borderBottom: '1px solid #e4e4e7',
                         boxSizing: 'border-box',
                         pageBreakAfter: idx % 2 === 1 ? 'always' : 'auto'
                       }}>
                    {/* Header - Simple B&W */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px', paddingBottom: '8px', borderBottom: '1.5px solid #000000' }}>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: '900', margin: 0, padding: 0, letterSpacing: '0.04em' }}>ARJÉ PASTELERÍA</h3>
                        <p style={{ fontSize: '9px', fontWeight: '700', margin: '2px 0 0 0', color: '#4b5563', textTransform: 'uppercase', letterSpacing: '0.12em' }}>Recibo de Nómina Semanal</p>
                      </div>
                      <div style={{ textAlign: 'right', fontSize: '9px' }}>
                        <p style={{ margin: '2px 0' }}><span style={{ fontWeight: 'bold' }}>FOLIO:</span> {p.receiptFolio}</p>
                        <p style={{ margin: '2px 0' }}><span style={{ fontWeight: 'bold' }}>EMISIÓN:</span> {dayjs().format('DD/MM/YYYY')}</p>
                      </div>
                    </div>

                    {/* Info Grid - Hex Colors & Inline Styles */}
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: 'repeat(2, 1fr)', 
                      gap: '4px 24px', 
                      marginBottom: '10px', 
                      padding: '10px 12px', 
                      backgroundColor: '#f7f7f7', 
                      borderRadius: '6px',
                      border: '1px solid #e5e7eb' 
                    }}>
                      {[
                        { label: 'Nombre:', value: p.nombre, bold: true },
                        { label: 'ID:', value: p.codigo_empleado || '---', mono: true },
                        { label: 'Puesto:', value: p.puesto || '---' },
                        { label: 'Rango:', value: p.weekRange, mono: true }
                      ].map((item, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '3px 0', borderBottom: '1px solid #ececec' }}>
                          <span style={{ fontWeight: 'bold', fontSize: '8px', textTransform: 'uppercase', minWidth: '48px', color: '#6b7280', letterSpacing: '0.06em' }}>{item.label}</span>
                          <span style={{ 
                            fontSize: '10px', 
                            fontWeight: item.bold ? 'bold' : 'normal', 
                            fontFamily: item.mono ? 'monospace' : 'inherit',
                            color: '#000000' 
                          }}>{item.value}</span>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1.25fr 0.95fr', gap: '10px', flex: 1, minHeight: 0, marginBottom: '8px' }}>
                      <div style={{
                        border: '1px solid #d9d9d9',
                        borderRadius: '6px',
                        overflow: 'hidden',
                        backgroundColor: '#ffffff',
                        display: 'flex',
                        flexDirection: 'column'
                      }}>
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: '64px 1fr 40px',
                          gap: '4px',
                          padding: '6px 8px',
                          backgroundColor: '#f4f4f5',
                          borderBottom: '1px solid #dddddd',
                          fontSize: '7px',
                          fontWeight: '900',
                          textTransform: 'uppercase',
                          color: '#52525b',
                          letterSpacing: '0.08em'
                        }}>
                          <span>Día</span>
                          <span>Horario</span>
                          <span style={{ textAlign: 'right' }}>Horas</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                          {p.dailyBreakdown.map((day, dayIndex) => (
                            <div
                              key={`${p.id}-${day.dayLabel}`}
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '64px 1fr 40px',
                                gap: '4px',
                                padding: '5px 8px',
                                borderBottom: dayIndex === p.dailyBreakdown.length - 1 ? 'none' : '1px solid #efefef',
                                fontSize: '8px',
                                color: '#111827',
                                alignItems: 'center',
                                minHeight: '22px'
                              }}
                            >
                              <span style={{ fontWeight: '700', textTransform: 'capitalize' }}>{day.dayLabel}</span>
                              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{day.scheduleLabel}</span>
                              <span style={{ textAlign: 'right', fontWeight: '700' }}>{day.hoursLabel}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 0 }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '8px' }}>
                        <thead>
                          <tr style={{ borderTop: '1.5px solid #000000', borderBottom: '1.5px solid #000000' }}>
                            <th style={{ textAlign: 'left', fontSize: '8px', textTransform: 'uppercase', padding: '6px 0', fontWeight: '900', color: '#000000', letterSpacing: '0.05em' }}>Concepto</th>
                            <th style={{ textAlign: 'center', fontSize: '8px', textTransform: 'uppercase', padding: '6px 0', fontWeight: '900', color: '#000000', letterSpacing: '0.05em' }}>Cantidad</th>
                            <th style={{ textAlign: 'right', fontSize: '8px', textTransform: 'uppercase', padding: '6px 0', fontWeight: '900', color: '#000000', letterSpacing: '0.05em' }}>Monto</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td style={{ padding: '6px 0', fontSize: '9px', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>Salario Base</td>
                            <td style={{ padding: '6px 0', fontSize: '9px', textAlign: 'center', fontStyle: 'italic', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>---</td>
                            <td style={{ padding: '6px 0', fontSize: '9px', textAlign: 'right', color: '#000000', borderBottom: '1px solid #f1f1f1', fontWeight: '700' }}>{formatCurrency(p.horas * p.salario_hora)}</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '6px 0', fontSize: '9px', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>Horas Reportadas</td>
                            <td style={{ padding: '6px 0', fontSize: '9px', textAlign: 'center', fontWeight: 'bold', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>{p.horas.toFixed(1)} hrs</td>
                            <td style={{ padding: '6px 0', fontSize: '9px', textAlign: 'right', fontStyle: 'italic', color: '#9ca3af', borderBottom: '1px solid #f1f1f1' }}>---</td>
                          </tr>
                          {p.extra_adjustments.map((adjustment) => (
                            <tr key={adjustment.id}>
                              <td style={{ padding: '6px 0', fontSize: '9px', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>{adjustment.concepto || 'Bonos y Extras'}</td>
                              <td style={{ padding: '6px 0', fontSize: '9px', textAlign: 'center', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>---</td>
                              <td style={{ padding: '6px 0', fontSize: '9px', textAlign: 'right', fontWeight: 'bold', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>+{formatCurrency(adjustment.monto)}</td>
                            </tr>
                          ))}
                          {p.discount_adjustments.map((adjustment) => (
                            <tr key={adjustment.id}>
                              <td style={{ padding: '6px 0', fontSize: '9px', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>{adjustment.concepto || 'Deducciones / Descuentos'}</td>
                              <td style={{ padding: '6px 0', fontSize: '9px', textAlign: 'center', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>---</td>
                              <td style={{ padding: '6px 0', fontSize: '9px', textAlign: 'right', fontWeight: 'bold', color: '#000000', borderBottom: '1px solid #f1f1f1' }}>-{formatCurrency(adjustment.monto)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr style={{ borderTop: '1.5px solid #000000', backgroundColor: '#f7f7f7' }}>
                            <td colSpan={2} style={{ padding: '9px 6px', fontWeight: '900', fontSize: '11px', textTransform: 'uppercase', color: '#000000', letterSpacing: '0.04em' }}>Total a Recibir</td>
                            <td style={{ padding: '9px 6px', fontWeight: '900', fontSize: '15px', textAlign: 'right', color: '#000000' }}>{formatCurrency(p.total)}</td>
                          </tr>
                        </tfoot>
                        </table>

                        <div style={{ borderTop: '1px solid #d4d4d8', paddingTop: '7px', marginTop: '2px' }}>
                          <p style={{ fontSize: '7px', fontWeight: '900', textTransform: 'uppercase', marginBottom: '3px', color: '#6b7280', letterSpacing: '0.08em' }}>Importe con letra</p>
                          <p style={{ fontSize: '8px', fontStyle: 'italic', fontWeight: '600', color: '#000000', margin: 0, lineHeight: 1.35 }}>{numeroALetras(p.total)}</p>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '7px', color: '#71717a', borderTop: '1px solid #e5e7eb', paddingTop: '6px', marginTop: '7px' }}>
                          <p style={{ margin: 0 }}><span style={{ fontWeight: 'bold', color: '#52525b' }}>Folio de confirmación:</span> {p.receiptFolio}</p>
                          <p style={{ margin: 0 }}>Documento sin validez fiscal</p>
                        </div>
                      </div>
                    </div>

                    {/* Signatures */}
                    <div style={{ marginTop: 'auto', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '34px', padding: '0 22px' }}>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ borderTop: '1px solid #000000', marginBottom: '3px', padding: '6px' }}></div>
                        <p style={{ fontSize: '8.5px', fontWeight: '900', color: '#000000', margin: 0 }}>{emitter}</p>
                        <p style={{ fontSize: '6.5px', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#6b7280', margin: 0 }}>Firma Emisor</p>
                      </div>
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ borderTop: '1px solid #000000', marginBottom: '3px', padding: '6px' }}></div>
                        <p style={{ fontSize: '8.5px', fontWeight: '900', color: '#000000', margin: 0 }}>{p.nombre}</p>
                        <p style={{ fontSize: '6.5px', textTransform: 'uppercase', letterSpacing: '0.12em', color: '#6b7280', margin: 0 }}>Firma Trabajador</p>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </DialogContent>
      </Dialog>

      {/* Confirm Save Dialog */}
      <Dialog open={showConfirmSave} onOpenChange={setShowConfirmSave}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Guardar Nómina</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <p className="text-sm text-muted-foreground">
              ¿Estás seguro de guardar la nómina para el periodo seleccionado? 
              <br /><br />
              Esto registrará los totales calculados de {selectedPayroll.length} empleado{selectedPayroll.length === 1 ? '' : 's'} seleccionado{selectedPayroll.length === 1 ? '' : 's'} y no se podrá deshacer fácilmente.
            </p>
          </div>
          <div className="flex justify-end gap-3 mt-4">
            <Button variant="outline" onClick={() => setShowConfirmSave(false)}>Cancelar</Button>
            <Button onClick={() => { setShowConfirmSave(false); handleSavePayroll(); }} className="bg-primary text-primary-foreground">Guardar Definitivamente</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
