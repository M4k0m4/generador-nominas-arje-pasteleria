import re

with open('src/components/Attendance.tsx', 'r') as f:
    content = f.read()

# 1. Imports
content = content.replace(
    "import {\n  ChevronLeft,",
    "import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';\nimport {\n  ChevronLeft,"
)

# 2. State
content = content.replace(
    "  const [isImporting, setIsImporting] = useState(false);",
    "  const [isImporting, setIsImporting] = useState(false);\n  const [editingDay, setEditingDay] = useState<{ empId: string, fecha: string } | null>(null);"
)

# 3. Computed before return
content = content.replace(
    "  return (\n    <div className=\"space-y-6\">",
    """  const editingAsis = editingDay ? 
    (asistenciasMap[editingDay.empId]?.[editingDay.fecha] || 
     normalizeAttendanceRecord(buildDefaultAttendance(editingDay.empId, editingDay.fecha, getWeekTagFromDate(startOfWeek))))
    : null;
  const editingEmp = editingDay ? empleados.find(e => e.id === editingDay.empId) : null;

  return (
    <div className="space-y-6">"""
)

# 4. TableCell content
# We will use regex to find the inner content of TableCell from `<div className="flex flex-col gap-2 md:gap-3">` to `</div>` just before `</TableCell>`
pattern = re.compile(r'(<TableCell[^>]*>\s*)<div className="flex flex-col gap-2 md:gap-3">.*?(?=</TableCell>)', re.DOTALL)

replacement = r'''\1<button
                          onClick={() => setEditingDay({ empId: emp.id, fecha })}
                          className="w-full h-full min-h-[60px] flex flex-col items-center justify-center p-2 rounded-lg hover:bg-muted/50 transition-colors gap-1 outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          {asis.tipo_dia === 'trabajado' ? (
                            <>
                              <span className="text-[10px] md:text-xs font-black text-green-700">✅ TRABAJADO</span>
                              <Badge variant="outline" className="bg-white text-green-600 border-green-200 text-[9px] md:text-[10px] font-bold">
                                {asis.entrada && asis.salida ? `${asis.entrada} - ${asis.salida}` : (asis.horas_manual ? `${asis.horas_manual}h Manual` : 'Sin horario')}
                              </Badge>
                            </>
                          ) : asis.tipo_dia === 'descanso' ? (
                            <>
                              <span className="text-[10px] md:text-xs font-black text-blue-700">😴 DESCANSO</span>
                              <Badge variant="outline" className="bg-white text-blue-600 border-blue-200 text-[9px] md:text-[10px] font-bold">Pagado</Badge>
                            </>
                          ) : (
                            <span className="text-[10px] md:text-xs font-black text-muted-foreground">❌ FALTA</span>
                          )}
                          {asis.notas && <span className="text-[8px] md:text-[9px] text-muted-foreground italic truncate max-w-full px-1 mt-1">📝 {asis.notas}</span>}
                        </button>
                      '''

content = pattern.sub(replacement, content)

# 5. Dialog at the end
dialog_block = """      </div>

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
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant={editingAsis.tipo_dia === 'trabajado' ? 'default' : 'outline'}
                  className={cn("flex flex-col h-auto py-3 px-1 text-xs font-bold transition-all", editingAsis.tipo_dia === 'trabajado' && "bg-green-600 text-white hover:bg-green-700")}
                  onClick={() => {
                    handleUpdate(editingDay.empId, editingDay.fecha, 'tipo_dia', 'trabajado');
                    if (!editingAsis.entrada) handleUpdate(editingDay.empId, editingDay.fecha, 'entrada', '08:00');
                    if (!editingAsis.salida) handleUpdate(editingDay.empId, editingDay.fecha, 'salida', '16:00');
                  }}
                >
                  <span className="text-lg mb-1">✅</span> Trabajado
                  <span className="text-[9px] font-normal opacity-80 mt-1">(08:00 - 16:00)</span>
                </Button>
                <Button
                  variant={editingAsis.tipo_dia === 'descanso' ? 'default' : 'outline'}
                  className={cn("flex flex-col h-auto py-3 px-1 text-xs font-bold transition-all", editingAsis.tipo_dia === 'descanso' && "bg-blue-600 text-white hover:bg-blue-700")}
                  onClick={() => handleUpdate(editingDay.empId, editingDay.fecha, 'tipo_dia', 'descanso')}
                >
                  <span className="text-lg mb-1">😴</span> Descanso
                  <span className="text-[9px] font-normal opacity-80 mt-1">(Pagado)</span>
                </Button>
                <Button
                  variant={editingAsis.tipo_dia === 'falta' ? 'default' : 'outline'}
                  className={cn("flex flex-col h-auto py-3 px-1 text-xs font-bold transition-all", editingAsis.tipo_dia === 'falta' && "bg-zinc-600 text-white hover:bg-zinc-700")}
                  onClick={() => handleUpdate(editingDay.empId, editingDay.fecha, 'tipo_dia', 'falta')}
                >
                  <span className="text-lg mb-1">❌</span> Falta
                  <span className="text-[9px] font-normal opacity-80 mt-1">(Sin Pago)</span>
                </Button>
              </div>

              {editingAsis.tipo_dia === 'trabajado' && (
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
                        Total: {getAttendancePayableHours(editingAsis).toFixed(1)}h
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
          <div className="flex justify-end pt-2 border-t">
            <Button onClick={() => setEditingDay(null)} className="font-bold w-full sm:w-auto">Listo</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
"""

content = content.replace(
    "      </div>\n    </div>\n  );\n}",
    dialog_block
)

with open('src/components/Attendance.tsx', 'w') as f:
    f.write(content)

print("Done")
