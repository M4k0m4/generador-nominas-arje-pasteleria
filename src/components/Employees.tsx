import React, { useMemo, useState } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';
import { UserPlus, Search, Edit2, Trash2, Shield, User, Upload, FileSpreadsheet, Download } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Empleado, UserRole } from '../types';
import { formatCurrency } from '../lib/calculations';
import { useAppStore } from '../store/useAppStore';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import { requestExportFileName } from '../lib/export';

type ImportRow = Record<string, string | number | boolean | null | undefined>;

const EMPLOYEE_IMPORT_TEMPLATE = [
  {
    ID: 'EMP-001',
    Nombre: 'Juan Perez',
    Correo: 'juan@empresa.com',
    Puesto: 'Panadero',
    Rol: 'user',
    'Salario por Hora': 50,
    'Dia de Pago': 'sabado',
    Activo: 'si',
  },
];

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

const normalizeOptionalEmail = (value: unknown) => {
  const normalized = normalizeString(value).toLowerCase();
  if (!normalized || ['na', 'n/a', 'sin correo', 'none', 'null', '-'].includes(normalized)) {
    return '';
  }

  return normalizeString(value);
};

const normalizeRole = (value: unknown): UserRole => {
  const normalized = normalizeString(value).toLowerCase();
  if (['owner', 'dueno', 'dueño', 'propietario'].includes(normalized)) return 'owner';
  if (['admin', 'administrador', 'jefa', 'gerente'].includes(normalized)) return 'admin';
  if (['capturista', 'captura'].includes(normalized)) return 'capturista';
  if (['consulta', 'viewer', 'solo lectura', 'lectura'].includes(normalized)) return 'consulta';
  if (['empleado'].includes(normalized)) return 'empleado';
  return 'user';
};

const normalizePayday = (value: unknown): 'viernes' | 'sabado' | 'lunes' => {
  const normalized = normalizeString(value).toLowerCase();
  if (normalized === 'viernes') return 'viernes';
  if (normalized === 'lunes') return 'lunes';
  return 'sabado';
};

const normalizeActive = (value: unknown): boolean => {
  const normalized = normalizeString(value).toLowerCase();
  if (!normalized) return true;
  return !['no', 'false', '0', 'inactivo'].includes(normalized);
};

const normalizeSalary = (value: unknown): number => {
  if (typeof value === 'number') return value;
  const parsed = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
};

export function Employees() {
  const { empleados, addEmpleado, updateEmpleado, deleteEmpleado, importEmpleados } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingEmpleado, setEditingEmpleado] = useState<Empleado | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Form state
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [rol, setRol] = useState<UserRole>('user');
  const [salario, setSalario] = useState('');
  const [diaPago, setDiaPago] = useState<'viernes' | 'sabado' | 'lunes'>('sabado');
  const [tipoContrato, setTipoContrato] = useState<'permanente' | 'eventual'>('permanente');
  const [puesto, setPuesto] = useState('');
  const [codigoEmpleado, setCodigoEmpleado] = useState('');
  const [showEventuales, setShowEventuales] = useState(false);

  const validateEmployeeForm = () => {
    if (!nombre || !salario) {
      toast.error('Por favor completa nombre y salario por hora');
      return false;
    }

    if (!email && !codigoEmpleado) {
      toast.error('Agrega un correo o un ID/codigo para poder guardar el empleado');
      return false;
    }

    return true;
  };

  const downloadTemplate = () => {
    const fileName = requestExportFileName('Plantilla-Empleados-ARJE.xlsx');
    if (!fileName) return;

    const worksheet = XLSX.utils.json_to_sheet(EMPLOYEE_IMPORT_TEMPLATE);
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 28 },
      { wch: 28 },
      { wch: 20 },
      { wch: 14 },
      { wch: 16 },
      { wch: 14 },
      { wch: 10 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla Empleados');
    XLSX.writeFile(workbook, fileName);
  };

  const exportCurrentEmployees = () => {
    const { empleados: latestEmpleados, saveToStorage } = useAppStore.getState();

    if (latestEmpleados.length === 0) {
      toast.error('No hay empleados para exportar');
      return;
    }

    try {
      saveToStorage();
    } catch (error) {
      console.error(error);
      toast.error('No se pudieron sincronizar los datos antes de exportar');
      return;
    }

    const exportDate = new Date();
    const dateStamp = exportDate.toLocaleDateString('sv-SE');
    const timeStamp = exportDate.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).replace(/:/g, '-');
    const fileName = requestExportFileName(`Respaldo-Empleados-ARJE-${dateStamp}-${timeStamp}.xlsx`);
    if (!fileName) return;

    const exportData = [...latestEmpleados]
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }))
      .map((empleado) => ({
      ID: empleado.codigo_empleado || '',
      Nombre: empleado.nombre,
      Correo: empleado.email,
      Puesto: empleado.puesto || '',
      Rol: empleado.rol,
      'Salario por Hora': empleado.salario_hora,
      'Salario por Día': Number((empleado.salario_hora * 8).toFixed(2)),
      'Día de Pago': empleado.dia_pago || 'sabado',
      Activo: empleado.activo ? 'si' : 'no',
      'Fecha de Registro': empleado.created_at instanceof Date
        ? empleado.created_at.toISOString().slice(0, 10)
        : '',
    }));

    const metadataSheet = XLSX.utils.json_to_sheet([
      {
        'Exportado el': exportDate.toLocaleString('es-MX'),
        'Total de empleados': exportData.length,
      },
    ]);

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    worksheet['!cols'] = [
      { wch: 12 },
      { wch: 28 },
      { wch: 28 },
      { wch: 20 },
      { wch: 14 },
      { wch: 16 },
      { wch: 16 },
      { wch: 14 },
      { wch: 10 },
      { wch: 16 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Empleados');
    XLSX.utils.book_append_sheet(workbook, metadataSheet, 'Resumen Exportacion');
    XLSX.writeFile(workbook, fileName);
    toast.success('Respaldo de empleados descargado');
  };

  const handleImportEmployees = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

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
        raw: false,
      });

      if (rows.length === 0) {
        toast.error('El archivo no contiene empleados para importar');
        return;
      }

      let skippedRows = 0;

      const normalizedEmployees: Array<Omit<Empleado, 'id' | 'created_at'>> = rows
        .map((row) => {
          const nombre = normalizeString(getCellValue(row, ['nombre', 'empleado', 'nombre completo']));
          const email = normalizeOptionalEmail(getCellValue(row, ['correo', 'email', 'correo electronico', 'correo electrónico']));
          const codigoEmpleado = normalizeString(
            getCellValue(row, ['id', 'id / código', 'id / codigo', 'codigo', 'código', 'codigo empleado', 'código empleado'])
          );
          const salarioHora = normalizeSalary(
            getCellValue(row, ['salario por hora', 'salario/hora', 'salario hr', 'salario_hora', 'salario hora', 'salario'])
          );

          if (!nombre || salarioHora <= 0 || (!email && !codigoEmpleado)) {
            skippedRows += 1;
            return null;
          }

          return {
            nombre,
            email,
            rol: normalizeRole(getCellValue(row, ['rol'])),
            tipo_pago: 'hora' as const,
            salario_hora: salarioHora,
            dia_pago: normalizePayday(getCellValue(row, ['dia de pago', 'día de pago', 'dia_pago', 'pago'])),
            puesto: normalizeString(getCellValue(row, ['puesto', 'cargo'])),
            codigo_empleado: codigoEmpleado,
            activo: normalizeActive(getCellValue(row, ['activo', 'estatus', 'estado'])),
          };
        })
        .filter((employee): employee is NonNullable<typeof employee> => employee !== null);

      if (normalizedEmployees.length === 0) {
        toast.error('No se encontró ninguna fila válida. Cada fila necesita nombre, salario por hora y al menos ID o correo.');
        return;
      }

      const result = importEmpleados(normalizedEmployees);
      toast.success(
        `Importación completada: ${result.created} creados, ${result.updated} actualizados${skippedRows ? `, ${skippedRows} omitidos` : ''}.`
      );
    } catch (error) {
      console.error(error);
      toast.error('No se pudo importar el archivo. Verifica que sea un Excel válido y no esté corrupto.');
    } finally {
      setIsImporting(false);
    }
  };

  const sortedEmpleados = useMemo(
    () => [...empleados].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })),
    [empleados]
  );

  const handleAddEmpleado = () => {
    if (!validateEmployeeForm()) {
      return;
    }

    try {
      addEmpleado({
        nombre,
        email,
        rol,
        tipo_pago: 'hora',
        salario_hora: Number(salario),
        dia_pago: diaPago,
        tipo_contrato: tipoContrato,
        puesto,
        codigo_empleado: codigoEmpleado,
        activo: true,
      });
      toast.success(tipoContrato === 'eventual' ? 'Eventual registrado correctamente' : 'Empleado agregado correctamente');
      setIsAddOpen(false);
      resetForm();
    } catch (err) {
      console.error(err);
      toast.error('No se pudo agregar el empleado');
    }
  };

  const handleUpdateEmpleado = () => {
    if (!editingEmpleado) return;
    if (!validateEmployeeForm()) return;

    try {
      updateEmpleado(editingEmpleado.id, {
        nombre,
        email,
        rol,
        tipo_pago: editingEmpleado.tipo_pago || 'hora',
        salario_hora: Number(salario),
        dia_pago: diaPago,
        tipo_contrato: tipoContrato,
        puesto,
        codigo_empleado: codigoEmpleado,
      });
      toast.success('Empleado actualizado');
      setEditingEmpleado(null);
      resetForm();
    } catch (err) {
      console.error(err);
      toast.error('No se pudo actualizar el empleado');
    }
  };

  const resetForm = () => {
    setNombre('');
    setEmail('');
    setRol('user');
    setSalario('');
    setDiaPago('sabado');
    setTipoContrato('permanente');
    setPuesto('');
    setCodigoEmpleado('');
  };

  const openEdit = (e: Empleado) => {
    setIsAddOpen(false);
    setEditingEmpleado(e);
    setNombre(e.nombre);
    setEmail(e.email);
    setRol(e.rol);
    setSalario(e.salario_hora.toString());
    setDiaPago(e.dia_pago || 'sabado');
    setTipoContrato(e.tipo_contrato || 'permanente');
    setPuesto(e.puesto || '');
    setCodigoEmpleado(e.codigo_empleado || '');
  };

  const handleReactivarEventual = (emp: Empleado) => {
    try {
      updateEmpleado(emp.id, { activo: true });
      toast.success(`${emp.nombre} reactivado como eventual`);
    } catch (err) {
      console.error(err);
      toast.error('No se pudo reactivar al eventual');
    }
  };

  const toggleActivo = (empleado: Empleado) => {
    try {
      updateEmpleado(empleado.id, { activo: !empleado.activo });
      toast.success(`Empleado ${empleado.activo ? 'desactivado' : 'activado'}`);
    } catch (err) {
      console.error(err);
      toast.error('No se pudo actualizar el estado del empleado');
    }
  };

  const filteredEmpleados = sortedEmpleados.filter(e =>
    e.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Split: permanentes activos vs eventuales (activos + inactivos separados)
  const permanentesActivos = filteredEmpleados.filter(
    e => e.activo && e.tipo_contrato !== 'eventual'
  );
  const eventualesActivos = filteredEmpleados.filter(
    e => e.activo && e.tipo_contrato === 'eventual'
  );
  const eventualesInactivos = filteredEmpleados.filter(
    e => !e.activo && e.tipo_contrato === 'eventual'
  );
  const inactivosNormales = filteredEmpleados.filter(
    e => !e.activo && e.tipo_contrato !== 'eventual'
  );

  const [empToDelete, setEmpToDelete] = useState<string | null>(null);

  const handleDeleteEmpleado = () => {
    if (!empToDelete) return;
    try {
      deleteEmpleado(empToDelete);
      toast.success('Empleado eliminado correctamente');
    } catch (err) {
      console.error(err);
      toast.error('No se pudo eliminar el empleado');
    } finally {
      setEmpToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-primary">Empleados</h2>
          <p className="text-muted-foreground">Administra el personal y sus tarifas por hora.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="empleados-import"
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleImportEmployees}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => document.getElementById('empleados-import')?.click()}
            disabled={isImporting}
            className="border-border text-foreground"
          >
            <Upload className="mr-2 h-4 w-4" />
            {isImporting ? 'Importando...' : 'Importar Excel'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={downloadTemplate}
            className="border-border text-foreground"
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Descargar Plantilla
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={exportCurrentEmployees}
            className="border-border text-foreground"
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar Empleados
          </Button>

          <Dialog open={isAddOpen || !!editingEmpleado} onOpenChange={(open) => {
            if (!open) {
              setIsAddOpen(false);
              setEditingEmpleado(null);
              resetForm();
            }
          }}>
            <Button onClick={() => setIsAddOpen(true)} className="bg-primary text-white hover:opacity-90">
              <UserPlus className="mr-2 h-4 w-4" /> Agregar Empleado
            </Button>
            <DialogContent className="bg-card border-border text-foreground sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="text-primary">{editingEmpleado ? 'Editar Empleado' : 'Nuevo Empleado'}</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  {editingEmpleado ? 'Modifica los datos del empleado.' : 'Registra un nuevo miembro del equipo.'}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre Completo</Label>
                  <Input 
                    id="nombre" 
                    placeholder="Ej. Juan Pérez" 
                    className="bg-background border-border" 
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Correo Electrónico (Google)</Label>
                  <Input 
                    id="email" 
                    type="email"
                    placeholder="ejemplo@gmail.com" 
                    className="bg-background border-border" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="rol">Rol</Label>
                    <Select value={rol} onValueChange={(v: UserRole) => setRol(v)}>
                      <SelectTrigger className="bg-background border-border">
                        <SelectValue placeholder="Seleccionar rol" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border text-popover-foreground">
                        <SelectItem value="owner">Owner</SelectItem>
                        <SelectItem value="admin">Administrador</SelectItem>
                        <SelectItem value="user">Usuario</SelectItem>
                        <SelectItem value="capturista">Capturista</SelectItem>
                        <SelectItem value="consulta">Consulta</SelectItem>
                        <SelectItem value="empleado">Empleado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tipo_contrato">Tipo de Contrato</Label>
                    <Select value={tipoContrato} onValueChange={(v: 'permanente' | 'eventual') => setTipoContrato(v)}>
                      <SelectTrigger className="bg-background border-border">
                        <SelectValue placeholder="Seleccionar tipo" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border text-popover-foreground">
                        <SelectItem value="permanente">Permanente</SelectItem>
                        <SelectItem value="eventual">Eventual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {tipoContrato !== 'eventual' && (
                <div className="space-y-2">
                    <Label htmlFor="dia_pago">Día de Pago</Label>
                    <Select value={diaPago} onValueChange={(v: 'viernes' | 'sabado' | 'lunes') => setDiaPago(v)}>
                      <SelectTrigger className="bg-background border-border">
                        <SelectValue placeholder="Seleccionar día" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border text-popover-foreground">
                        <SelectItem value="viernes">Viernes (Sab-Vie)</SelectItem>
                        <SelectItem value="sabado">Sábado (Dom-Sab)</SelectItem>
                        <SelectItem value="lunes">Lunes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {tipoContrato === 'eventual' && (
                  <div className="rounded-lg bg-orange-50 border border-orange-200 px-3 py-2 text-xs text-orange-700">
                    <strong>Eventual:</strong> Sin ciclo fijo de pago. Aparecerá en Asistencia y Nómina mientras esté activo. Al liquidarlo se marcará inactivo automáticamente.
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="salario">Tarifa por hora</Label>
                  <Input 
                    id="salario" 
                    type="number" 
                    placeholder="0.00" 
                    className="bg-background border-border" 
                    value={salario}
                    onChange={(e) => setSalario(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="codigo_empleado">ID / Código (Opcional)</Label>
                    <Input 
                      id="codigo_empleado" 
                      placeholder="Ej. EMP-001" 
                      className="bg-background border-border" 
                      value={codigoEmpleado}
                      onChange={(e) => setCodigoEmpleado(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="puesto">Puesto / Cargo (Opcional)</Label>
                    <Input 
                      id="puesto" 
                      placeholder="Ej. Pastelero" 
                      className="bg-background border-border" 
                      value={puesto}
                      onChange={(e) => setPuesto(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={editingEmpleado ? handleUpdateEmpleado : handleAddEmpleado} className="bg-primary text-primary-foreground hover:opacity-90 w-full">
                  {editingEmpleado ? 'Actualizar' : 'Guardar'} Empleado
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <Card className="bg-muted/30 border-border p-4">
        <div className="flex flex-col gap-1 text-sm text-muted-foreground">
          <p className="font-semibold text-foreground">Importación maestra de empleados</p>
          <p>Usa un Excel con columnas como: ID, Nombre, Correo, Puesto, Rol, Salario por Hora, Día de Pago y Activo.</p>
          <p>Si un empleado ya existe por ID o correo, se actualiza. Si no existe, se crea.</p>
        </div>
      </Card>

      <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2">
        <Search className="w-4 h-4 text-muted-foreground" />
        <input 
          type="text" 
          placeholder="Buscar empleado..." 
          className="bg-transparent border-none outline-none text-sm text-foreground w-full"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* ── TABLA: Permanentes activos ── */}
      <Card className="bg-card border-border text-foreground overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground">ID / Nombre</TableHead>
              <TableHead className="text-muted-foreground">Puesto</TableHead>
              <TableHead className="text-muted-foreground">Rol</TableHead>
              <TableHead className="text-muted-foreground">Salario / Hora</TableHead>
              <TableHead className="text-muted-foreground">Estado</TableHead>
              <TableHead className="text-muted-foreground text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {permanentesActivos.map((e, index) => (
              <TableRow key={e.id} className="border-border hover:bg-muted/20">
                <TableCell className="font-medium">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold border", avatarTones[index % avatarTones.length])}>
                      {getInitials(e.nombre)}
                    </div>
                    <div>
                      <p className="flex items-center gap-2">
                        {e.nombre}
                        {e.codigo_empleado && (
                          <span className="text-[9px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground font-mono">
                            {e.codigo_empleado}
                          </span>
                        )}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{e.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell><span className="text-xs text-muted-foreground">{e.puesto || '---'}</span></TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    {e.rol === 'owner' || e.rol === 'admin' ? <Shield className="w-3 h-3 text-primary" /> : <User className="w-3 h-3 text-muted-foreground" />}
                    <span className="capitalize text-xs">{e.rol}</span>
                  </div>
                </TableCell>
                <TableCell className="font-bold">
                  {formatCurrency(e.salario_hora)}
                  <span className="text-[10px] text-muted-foreground ml-1">/ hr</span>
                  <p className="text-[10px] font-normal text-muted-foreground">Pago: {e.dia_pago || 'Sábado'}</p>
                </TableCell>
                <TableCell>
                  <Badge className={cn("cursor-pointer", e.activo ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200")} onClick={() => toggleActivo(e)}>
                    {e.activo ? 'Activo' : 'Inactivo'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button onClick={() => openEdit(e)} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"><Edit2 className="h-4 w-4" /></Button>
                    <Button onClick={() => setEmpToDelete(e.id)} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {permanentesActivos.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-10 text-center text-muted-foreground text-sm">No hay empleados permanentes activos.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      {/* ── SECCIÓN: Eventuales activos ── */}
      {eventualesActivos.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-orange-600">⚡ Eventuales activos ({eventualesActivos.length})</span>
            <div className="flex-1 h-px bg-orange-200" />
          </div>
          <Card className="border-orange-200 bg-orange-50/40 overflow-hidden">
            <Table>
              <TableHeader className="bg-orange-100/60">
                <TableRow className="border-orange-200 hover:bg-transparent">
                  <TableHead className="text-orange-800">Nombre</TableHead>
                  <TableHead className="text-orange-800">Puesto</TableHead>
                  <TableHead className="text-orange-800">Tarifa / hr</TableHead>
                  <TableHead className="text-orange-800 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {eventualesActivos.map((e, index) => (
                  <TableRow key={e.id} className="border-orange-100 hover:bg-orange-50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border", avatarTones[index % avatarTones.length])}>{getInitials(e.nombre)}</div>
                        <div>
                          <p className="flex items-center gap-1.5 text-sm">
                            {e.nombre}
                            <span className="text-[9px] bg-orange-100 border border-orange-300 text-orange-700 px-1.5 py-0.5 rounded-full font-black uppercase tracking-wide">EVENTUAL</span>
                          </p>
                          {e.codigo_empleado && <p className="text-[10px] text-muted-foreground font-mono">{e.codigo_empleado}</p>}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell><span className="text-xs text-muted-foreground">{e.puesto || '---'}</span></TableCell>
                    <TableCell className="font-bold text-sm">{formatCurrency(e.salario_hora)}<span className="text-[10px] text-muted-foreground ml-1">/ hr</span></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button onClick={() => openEdit(e)} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"><Edit2 className="h-4 w-4" /></Button>
                        <Button onClick={() => setEmpToDelete(e.id)} variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* ── SECCIÓN: Eventuales liquidados/inactivos ── */}
      {eventualesInactivos.length > 0 && (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowEventuales(v => !v)}
            className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>🏁 Eventuales liquidados ({eventualesInactivos.length})</span>
            <span className="text-lg leading-none">{showEventuales ? '▲' : '▼'}</span>
          </button>
          {showEventuales && (
            <Card className="border-border bg-muted/20 overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-muted-foreground">Nombre</TableHead>
                    <TableHead className="text-muted-foreground">Puesto</TableHead>
                    <TableHead className="text-muted-foreground">Tarifa / hr</TableHead>
                    <TableHead className="text-muted-foreground text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eventualesInactivos.map((e, index) => (
                    <TableRow key={e.id} className="border-border opacity-60 hover:opacity-100 hover:bg-muted/20">
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold border grayscale", avatarTones[index % avatarTones.length])}>{getInitials(e.nombre)}</div>
                          <div>
                            <p className="flex items-center gap-1.5 text-sm line-through text-muted-foreground">{e.nombre}</p>
                            <p className="text-[9px] text-muted-foreground">Liquidado</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><span className="text-xs text-muted-foreground">{e.puesto || '---'}</span></TableCell>
                      <TableCell className="font-bold text-sm text-muted-foreground">{formatCurrency(e.salario_hora)}<span className="text-[10px] ml-1">/ hr</span></TableCell>
                      <TableCell className="text-right">
                        <Button onClick={() => handleReactivarEventual(e)} size="sm" variant="outline" className="h-7 text-[10px] font-black border-orange-300 text-orange-700 hover:bg-orange-50">
                          ↩ Reactivar
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </div>
      )}

      <Dialog open={!!empToDelete} onOpenChange={(open) => !open && setEmpToDelete(null)}>
        <DialogContent className="bg-card border-border text-foreground sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Confirmar Eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que deseas eliminar este empleado? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setEmpToDelete(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDeleteEmpleado}>Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
