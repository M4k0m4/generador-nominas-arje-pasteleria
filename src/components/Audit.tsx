import React, { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { Download, Search, ShieldCheck } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useAppStore } from '../store/useAppStore';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { requestExportFileName } from '../lib/export';
import { toast } from 'sonner';

const actionLabels: Record<string, string> = {
  create: 'Creación',
  update: 'Actualización',
  delete: 'Eliminación',
  import: 'Importación',
  export: 'Exportación',
  login: 'Inicio de sesión',
  logout: 'Cierre de sesión',
};

const actionTone: Record<string, string> = {
  create: 'bg-green-100 text-green-700 border-green-200',
  update: 'bg-blue-100 text-blue-700 border-blue-200',
  delete: 'bg-red-100 text-red-700 border-red-200',
  import: 'bg-violet-100 text-violet-700 border-violet-200',
  export: 'bg-amber-100 text-amber-700 border-amber-200',
  login: 'bg-slate-100 text-slate-700 border-slate-200',
  logout: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function Audit() {
  const { auditLogs, activeTenant } = useAppStore();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return auditLogs;

    return auditLogs.filter((log) =>
      [log.actor_name, log.actor_role, log.action, log.entity, log.summary, log.entity_id]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [auditLogs, searchTerm]);

  const exportAudit = () => {
    if (auditLogs.length === 0) {
      toast.error('No hay eventos de auditoría para exportar');
      return;
    }

    const fileName = requestExportFileName(`Auditoria-${activeTenant.slug}-${dayjs().format('YYYY-MM-DD-HH-mm')}.xlsx`);
    if (!fileName) return;

    const worksheet = XLSX.utils.json_to_sheet(
      auditLogs.map((log) => ({
        Fecha: dayjs(log.created_at).format('YYYY-MM-DD HH:mm:ss'),
        Tenant: activeTenant.name,
        Actor: log.actor_name,
        Rol: log.actor_role,
        Accion: actionLabels[log.action] || log.action,
        Entidad: log.entity,
        'ID Entidad': log.entity_id || '',
        Resumen: log.summary,
        Antes: log.before ? JSON.stringify(log.before) : '',
        Despues: log.after ? JSON.stringify(log.after) : '',
      }))
    );
    worksheet['!cols'] = [
      { wch: 20 },
      { wch: 24 },
      { wch: 24 },
      { wch: 12 },
      { wch: 16 },
      { wch: 14 },
      { wch: 26 },
      { wch: 44 },
      { wch: 60 },
      { wch: 60 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Auditoria');
    XLSX.writeFile(workbook, fileName);
    toast.success('Auditoría exportada correctamente');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-primary">Auditoría</h2>
          <p className="text-muted-foreground">
            Bitácora de acciones por tenant para rastrear cambios y eliminaciones.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={exportAudit} className="border-border text-foreground">
          <Download className="mr-2 h-4 w-4" />
          Exportar Auditoría
        </Button>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Tenant Activo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-black text-primary">{activeTenant.name}</div>
            <p className="text-xs text-muted-foreground">{activeTenant.slug}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Eventos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-primary">{auditLogs.length}</div>
            <p className="text-xs text-muted-foreground">Últimos 1000 eventos locales</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Cobertura</CardTitle>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-green-600" />
            <div>
              <div className="text-sm font-black text-foreground">Cambios críticos</div>
              <p className="text-xs text-muted-foreground">Crear, editar, importar y eliminar</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2">
        <Search className="w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Buscar por actor, acción, entidad o resumen..."
          className="bg-transparent border-none outline-none text-sm text-foreground w-full"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
      </div>

      <Card className="bg-card border-border text-foreground overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Fecha</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead>Entidad</TableHead>
              <TableHead>Resumen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.map((log) => (
              <TableRow key={log.id} className="border-border hover:bg-muted/20">
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {dayjs(log.created_at).format('DD/MM/YYYY HH:mm:ss')}
                </TableCell>
                <TableCell>
                  <div className="font-bold text-sm">{log.actor_name}</div>
                  <div className="text-xs text-muted-foreground">{log.actor_role}</div>
                </TableCell>
                <TableCell>
                  <Badge className={actionTone[log.action] || 'bg-muted text-foreground'}>
                    {actionLabels[log.action] || log.action}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="text-sm font-bold capitalize">{log.entity}</div>
                  {log.entity_id && <div className="text-[10px] font-mono text-muted-foreground">{log.entity_id}</div>}
                </TableCell>
                <TableCell className="text-sm">{log.summary}</TableCell>
              </TableRow>
            ))}
            {filteredLogs.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-muted-foreground">
                  Todavía no hay eventos de auditoría para mostrar.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
