import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Users, Clock, TrendingUp } from 'lucide-react';
import { formatCurrency } from '../lib/calculations';
import { useAppStore } from '../store/useAppStore';
import { BrandMark } from './BrandMark';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { buildMonthlySummary, getAttendancePayableHours, getAttendanceStatusByKey, getStartOfPayCycle, normalizeAttendanceRecord } from '../lib/attendance';
import { cn } from '../lib/utils';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

dayjs.extend(relativeTime);
dayjs.extend(customParseFormat);

const avatarTones = [
  'bg-violet-100 text-violet-700 border-violet-200',
  'bg-emerald-100 text-emerald-700 border-emerald-200',
  'bg-amber-100 text-amber-700 border-amber-200',
  'bg-sky-100 text-sky-700 border-sky-200',
  'bg-rose-100 text-rose-700 border-rose-200',
];

const getInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase() || '--';

const isTodayInsidePayrollRange = (week: string) => {
  const [startDate, endDate] = week.split(' - ');
  const start = dayjs(startDate, 'DD/MM/YYYY', true);
  const end = dayjs(endDate, 'DD/MM/YYYY', true);
  const today = dayjs().startOf('day');

  return start.isValid() && end.isValid() && today.valueOf() >= start.startOf('day').valueOf() && today.valueOf() <= end.endOf('day').valueOf();
};

export function Dashboard() {
  const { empleados, asistencias, nominas, attendanceStatuses } = useAppStore();
  const today = dayjs().format('YYYY-MM-DD');
  const currentMonth = dayjs().format('YYYY-MM');

  const activeEmployees = useMemo(
    () => empleados.filter((empleado) => empleado.activo),
    [empleados]
  );

  const todayAttendanceByEmployee = useMemo(() => {
    const activeEmployeeIds = new Set(activeEmployees.map((empleado) => empleado.id));
    const byEmployee = new Map<string, ReturnType<typeof normalizeAttendanceRecord>>();

    asistencias
      .filter((asistencia) => asistencia.fecha === today && activeEmployeeIds.has(asistencia.empleado_id))
      .map((asistencia) => normalizeAttendanceRecord(asistencia, attendanceStatuses))
      .forEach((asistencia) => {
        byEmployee.set(asistencia.empleado_id, asistencia);
      });

    return byEmployee;
  }, [activeEmployees, asistencias, attendanceStatuses, today]);

  const presentTodayCount = useMemo(
    () =>
      Array.from(todayAttendanceByEmployee.values()).filter((asistencia) => {
        const status = getAttendanceStatusByKey(asistencia.attendance_status_id || asistencia.tipo_dia, attendanceStatuses);
        return status.requires_time && getAttendancePayableHours(asistencia, attendanceStatuses) > 0;
      }).length,
    [attendanceStatuses, todayAttendanceByEmployee]
  );

  const todayRows = useMemo(
    () =>
      activeEmployees
        .map((emp, index) => {
          const asistencia = todayAttendanceByEmployee.get(emp.id);
          const normalizedAsis = asistencia ? normalizeAttendanceRecord(asistencia, attendanceStatuses) : null;
          const status = normalizedAsis
            ? getAttendanceStatusByKey(normalizedAsis.attendance_status_id || normalizedAsis.tipo_dia, attendanceStatuses)
            : null;
          const payableHours = normalizedAsis ? getAttendancePayableHours(normalizedAsis, attendanceStatuses) : 0;
          const isPresent = Boolean(status?.requires_time && payableHours > 0);

          return {
            emp,
            index,
            normalizedAsis,
            status,
            payableHours,
            isPresent,
          };
        })
        .sort((a, b) => {
          if (a.isPresent !== b.isPresent) return a.isPresent ? -1 : 1;
          return a.emp.nombre.localeCompare(b.emp.nombre, 'es', { sensitivity: 'base' });
        }),
    [activeEmployees, attendanceStatuses, todayAttendanceByEmployee]
  );

  const todayWorkedHours = useMemo(
    () => todayRows.reduce((sum, row) => sum + row.payableHours, 0),
    [todayRows]
  );

  const notPresentTodayCount = Math.max(0, activeEmployees.length - presentTodayCount);

  const weeklyPaidTotal = useMemo(
    () => nominas
      .filter((nomina) => isTodayInsidePayrollRange(nomina.semana))
      .reduce((total, nomina) => total + (nomina.pago_total || 0), 0),
    [nominas]
  );

  const weeklyCalculatedTotal = useMemo(
    () =>
      activeEmployees.reduce((total, emp) => {
        const cycle = emp.dia_pago === 'viernes' ? 'viernes' : 'sabado';
        const start = getStartOfPayCycle(dayjs(), cycle);
        const end = start.add(6, 'day');
        const hours = asistencias
          .filter((asistencia) => asistencia.empleado_id === emp.id)
          .filter((asistencia) => asistencia.fecha >= start.format('YYYY-MM-DD') && asistencia.fecha <= end.format('YYYY-MM-DD'))
          .map((asistencia) => normalizeAttendanceRecord(asistencia, attendanceStatuses))
          .reduce((sum, asistencia) => sum + getAttendancePayableHours(asistencia, attendanceStatuses), 0);

        return total + hours * (emp.salario_hora || 0);
      }, 0),
    [activeEmployees, asistencias, attendanceStatuses]
  );

  const monthlySummary = useMemo(
    () => buildMonthlySummary(currentMonth, empleados, asistencias, nominas, attendanceStatuses),
    [asistencias, attendanceStatuses, currentMonth, empleados, nominas]
  );

  const monthlyPayrollByEmployee = useMemo(() => {
    const payrollsThisMonth = nominas.filter((nomina) => dayjs(nomina.created_at).format('YYYY-MM') === currentMonth);
    const attendancesThisMonth = asistencias
      .map((asistencia) => normalizeAttendanceRecord(asistencia, attendanceStatuses))
      .filter((asistencia) => dayjs(asistencia.fecha).format('YYYY-MM') === currentMonth);

    return activeEmployees
      .map((emp) => {
        const employeePayrolls = payrollsThisMonth.filter((nomina) => nomina.empleado_id === emp.id);
        const employeeAttendances = attendancesThisMonth.filter((asistencia) => asistencia.empleado_id === emp.id);
        const hours = employeeAttendances.reduce((sum, asistencia) => sum + getAttendancePayableHours(asistencia, attendanceStatuses), 0);
        const calculatedTotal = hours * (emp.salario_hora || 0);
        const savedTotal = employeePayrolls.reduce((sum, nomina) => sum + (nomina.pago_total || 0), 0);
        const latestPayroll = [...employeePayrolls].sort((a, b) => dayjs(b.created_at).valueOf() - dayjs(a.created_at).valueOf())[0];

        return {
          id: emp.id,
          nombre: emp.nombre ? emp.nombre.split(' ')[0] : '---',
          fullName: emp.nombre || 'Sin Nombre',
          codigo: emp.codigo_empleado || '',
          total: calculatedTotal,
          savedTotal,
          hours,
          payrollCount: employeePayrolls.length,
          latestWeek: latestPayroll?.semana || 'Sin nómina este mes',
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [activeEmployees, asistencias, attendanceStatuses, currentMonth, nominas]);

  const monthlyCalculatedTotal = useMemo(
    () => monthlyPayrollByEmployee.reduce((sum, employee) => sum + employee.total, 0),
    [monthlyPayrollByEmployee]
  );

  const monthlySavedTotal = useMemo(
    () => monthlyPayrollByEmployee.reduce((sum, employee) => sum + employee.savedTotal, 0),
    [monthlyPayrollByEmployee]
  );

  const monthlyChartData = useMemo(
    () =>
      monthlyPayrollByEmployee
        .filter((employee) => employee.total > 0)
        .slice(0, 8)
        .map((employee) => ({
          name: employee.nombre,
          total: Number(employee.total.toFixed(2)),
        })),
    [monthlyPayrollByEmployee]
  );

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-primary">Dashboard</h2>
          <p className="text-muted-foreground">
            Operación de hoy y nómina de {dayjs(currentMonth).format('MMMM YYYY')}.
          </p>
        </div>
        <div className="w-40 flex justify-end">
          <BrandMark compact className="scale-90 origin-right" />
        </div>
      </header>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-7 bg-card border-border text-foreground">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-primary flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Hoy
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Estado operativo del equipo.</p>
            </div>
            <span className="text-[10px] uppercase tracking-wider font-bold opacity-50">{dayjs().format('dddd, DD MMMM')}</span>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-lg bg-muted/40 p-3">
                <p className="text-[10px] uppercase font-bold text-muted-foreground">Activos</p>
                <p className="text-2xl font-black">{activeEmployees.length}</p>
              </div>
              <div className="rounded-lg bg-green-50 p-3 text-green-700">
                <p className="text-[10px] uppercase font-bold">Presentes</p>
                <p className="text-2xl font-black">{presentTodayCount}</p>
              </div>
              <div className="rounded-lg bg-red-50 p-3 text-red-700">
                <p className="text-[10px] uppercase font-bold">No presentes</p>
                <p className="text-2xl font-black">{notPresentTodayCount}</p>
              </div>
              <div className="rounded-lg bg-primary/5 p-3 text-primary">
                <p className="text-[10px] uppercase font-bold">Horas hoy</p>
                <p className="text-2xl font-black">{todayWorkedHours.toFixed(1)}</p>
              </div>
            </div>

            <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
              {activeEmployees.length === 0 ? (
                <div className="text-center py-10 border-2 border-dashed border-border rounded-xl">
                  <p className="text-sm text-muted-foreground">No hay empleados activos registrados.</p>
                </div>
              ) : todayRows.map(({ emp, index, normalizedAsis, status, payableHours, isPresent }) => {
                return (
                  <div key={emp.id} className="flex items-center gap-3 px-3 py-3 hover:bg-muted/30">
                    <div className={cn("w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-bold border shrink-0", avatarTones[index % avatarTones.length])}>
                      {getInitials(emp.nombre)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate text-foreground">
                        {emp.nombre}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge 
                          variant="outline"
                          className={cn(
                            "text-[10px] h-5 uppercase",
                            status?.counts_as_absence ? "bg-red-500/10 text-red-600 border-red-500/20" :
                            isPresent ? "bg-green-500/10 text-green-600 border-green-500/20" :
                            "bg-muted text-muted-foreground opacity-70"
                          )}
                        >
                          {status?.label || 'Sin registro'}
                        </Badge>
                        {normalizedAsis?.entrada && (
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {normalizedAsis.entrada} {normalizedAsis.salida ? `- ${normalizedAsis.salida}` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right min-w-[56px]">
                      {isPresent ? (
                        <>
                        <p className="text-xs font-bold text-foreground">{payableHours.toFixed(1)}h</p>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Hoy</p>
                        </>
                      ) : (
                        <p className="text-[10px] font-bold uppercase text-muted-foreground">Pendiente</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-5 bg-card border-border text-foreground">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-primary flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Nómina del Mes
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Calculado con asistencias y salarios por hora.</p>
            </div>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-bold">
              {dayjs(currentMonth).format('MMMM YYYY')}
            </Badge>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="rounded-xl bg-primary/5 border border-primary/10 p-4">
                <span className="text-xs font-medium text-muted-foreground">Total calculado</span>
                <div className="mt-1 text-3xl font-black text-primary">{formatCurrency(monthlyCalculatedTotal)}</div>
                <p className="mt-1 text-[10px] text-muted-foreground">{formatCurrency(weeklyCalculatedTotal)} calculado esta semana</p>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-[10px] uppercase font-bold text-muted-foreground">Guardado</p>
                  <p className="text-xl font-black">{formatCurrency(monthlySavedTotal)}</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-[10px] uppercase font-bold text-muted-foreground">Horas</p>
                  <p className="text-xl font-black">{monthlySummary.payableHours.toFixed(1)}</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-[10px] uppercase font-bold text-muted-foreground">Días</p>
                  <p className="text-xl font-black">{monthlySummary.workedDays}</p>
                </div>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-[10px] uppercase font-bold text-muted-foreground">Ausencias</p>
                  <p className="text-xl font-black text-red-600">{monthlySummary.absenceDays}</p>
                </div>
              </div>
              <div className="h-52 rounded-lg border border-border/70 bg-background p-3">
                {monthlyChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={42} />
                      <Tooltip formatter={(value) => formatCurrency(Number(value))} cursor={{ fill: 'hsl(var(--muted))' }} />
                      <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                    Sin salarios calculados para graficar.
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border text-foreground">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-primary flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Detalle Mensual por Empleado
            </CardTitle>
            <p className="text-[10px] text-muted-foreground mt-1 font-medium italic">
              Compara el monto operativo calculado contra lo que ya quedó guardado.
            </p>
          </div>
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-bold">
            {dayjs(currentMonth).format('MMMM YYYY')}
          </Badge>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-3 py-2 text-left font-bold">Empleado</th>
                  <th className="px-3 py-2 text-right font-bold">Monto calculado</th>
                  <th className="px-3 py-2 text-right font-bold">Horas</th>
                  <th className="px-3 py-2 text-right font-bold">Guardado</th>
                  <th className="px-3 py-2 text-right font-bold">Registros</th>
                  <th className="px-3 py-2 text-left font-bold">Último periodo</th>
                </tr>
              </thead>
              <tbody>
                {monthlyPayrollByEmployee.map((employee, index) => (
                  <tr key={employee.id} className="border-b border-border/60 last:border-0 hover:bg-muted/30">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold border", avatarTones[index % avatarTones.length])}>
                          {getInitials(employee.fullName)}
                        </div>
                        <div>
                          <p className="font-bold text-foreground">{employee.fullName}</p>
                          {employee.codigo && <p className="text-[10px] text-muted-foreground font-mono">{employee.codigo}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-black text-primary">{formatCurrency(employee.total)}</td>
                    <td className="px-3 py-3 text-right font-bold">{employee.hours.toFixed(1)}</td>
                    <td className="px-3 py-3 text-right font-bold text-muted-foreground">{formatCurrency(employee.savedTotal)}</td>
                    <td className="px-3 py-3 text-right">
                      <Badge variant="secondary" className="bg-muted text-muted-foreground border-transparent">
                        {employee.payrollCount}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{employee.latestWeek}</td>
                  </tr>
                ))}
                {monthlyPayrollByEmployee.length > 0 && (
                  <tr className="bg-primary/5 border-t-2 border-primary/20">
                    <td className="px-3 py-3 font-black text-primary">Total general</td>
                    <td className="px-3 py-3 text-right font-black text-primary">
                      {formatCurrency(monthlyPayrollByEmployee.reduce((sum, employee) => sum + employee.total, 0))}
                    </td>
                    <td className="px-3 py-3 text-right font-black">
                      {monthlyPayrollByEmployee.reduce((sum, employee) => sum + employee.hours, 0).toFixed(1)}
                    </td>
                    <td className="px-3 py-3 text-right font-black text-muted-foreground">
                      {formatCurrency(monthlySavedTotal)}
                    </td>
                    <td className="px-3 py-3 text-right font-black">
                      {monthlyPayrollByEmployee.reduce((sum, employee) => sum + employee.payrollCount, 0)}
                    </td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">Todos los empleados activos</td>
                  </tr>
                )}
                {monthlyPayrollByEmployee.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-10 text-center text-muted-foreground">
                      No hay empleados activos para mostrar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
