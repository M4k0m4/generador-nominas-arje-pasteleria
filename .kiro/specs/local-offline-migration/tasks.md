# Plan de Implementación: Migración Local-Offline ARJÉ-PASTELERÍA

## Descripción General

Este plan implementa la migración de ARJÉ-PASTELERÍA desde una arquitectura basada en Firebase hacia una arquitectura 100% local que funciona sin servicios externos. La aplicación resultante se ejecutará completamente en el navegador, persistiendo datos en localStorage y eliminando todas las dependencias de Firebase.

## Tareas

- [ ] 1. Configurar infraestructura core de almacenamiento local
  - [x] 1.1 Crear LocalStorageService con métodos get, set, remove, clear y has
    - Implementar serialización/deserialización JSON con manejo de Dates
    - Agregar manejo de errores para QuotaExceededError
    - Implementar fallback a memoria si localStorage no está disponible
    - Crear función para verificar disponibilidad de localStorage
    - _Requisitos: 4.1, 4.2, 4.8, 4.9_

  - [ ]* 1.2 Escribir tests unitarios para LocalStorageService
    - Probar operaciones get/set/remove/clear
    - Probar serialización de tipos complejos (Date, arrays, objetos)
    - Probar manejo de errores y fallbacks
    - _Requisitos: 4.1, 4.2_

- [ ] 2. Implementar autenticación local
  - [x] 2.1 Actualizar useAuthStore.ts con usuarios hardcodeados
    - Definir array USERS con admin/arje2024 y usuario/arje2024
    - Eliminar todos los imports de firebase/auth
    - Implementar función login() que valide contra USERS
    - Implementar función logout() que limpie localStorage
    - Implementar función restoreSession() para recuperar sesión al cargar
    - Agregar persistencia de sesión en localStorage con expiración (24 horas)
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [ ]* 2.2 Escribir tests unitarios para autenticación
    - Probar login con credenciales válidas
    - Probar login con credenciales inválidas
    - Probar persistencia y restauración de sesión
    - Probar expiración de sesión
    - _Requisitos: 2.2, 2.3, 2.4, 2.7_

  - [x] 2.3 Actualizar componente Login.tsx
    - Eliminar imports de Firebase
    - Eliminar botón de autenticación con Google
    - Eliminar funcionalidad de registro
    - Conectar formulario con useAuthStore local
    - Actualizar manejo de errores para mostrar mensajes apropiados
    - _Requisitos: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

- [ ] 3. Checkpoint - Verificar autenticación local
  - Asegurarse de que el login funciona con ambos usuarios hardcodeados
  - Verificar que la sesión persiste al recargar la página
  - Preguntar al usuario si hay dudas o problemas

- [ ] 4. Migrar capa de datos a localStorage
  - [x] 4.1 Actualizar useAppStore.ts con integración de localStorage
    - Eliminar todos los imports de firebase/firestore
    - Actualizar tipo Module para eliminar 'pedidos' y 'cotizaciones'
    - Implementar función loadFromStorage() para cargar datos al iniciar
    - Implementar función saveToStorage() para persistir cambios
    - Crear función generateId() para generar IDs únicos
    - _Requisitos: 4.1, 4.2, 4.3, 4.8, 4.9, 10.1_

  - [x] 4.2 Implementar operaciones CRUD para Empleados
    - Implementar addEmpleado() con generación de ID y persistencia
    - Implementar updateEmpleado() con actualización en localStorage
    - Implementar deleteEmpleado() con eliminación de localStorage
    - Asegurar que cada operación llame a saveToStorage()
    - _Requisitos: 4.4, 4.5, 4.6_

  - [x] 4.3 Implementar operaciones CRUD para Asistencia
    - Implementar addAsistencia() con generación de ID y persistencia
    - Implementar updateAsistencia() con actualización en localStorage
    - Implementar deleteAsistencia() con eliminación de localStorage
    - Asegurar que cada operación llame a saveToStorage()
    - _Requisitos: 4.4, 4.5, 4.6_

  - [x] 4.4 Implementar operaciones CRUD para Nómina
    - Implementar addNomina() con generación de ID y persistencia
    - Implementar updateNomina() con actualización en localStorage
    - Implementar deleteNomina() con eliminación de localStorage
    - Asegurar que cada operación llame a saveToStorage()
    - _Requisitos: 4.4, 4.5, 4.6_

  - [ ]* 4.5 Escribir tests de integración para operaciones CRUD
    - Probar persistencia de datos entre recargas simuladas
    - Probar operaciones CRUD para cada tipo de entidad
    - Verificar integridad de datos después de múltiples operaciones
    - _Requisitos: 4.4, 4.5, 4.6, 4.7_

- [ ] 5. Checkpoint - Verificar capa de datos
  - Asegurarse de que todas las operaciones CRUD funcionan correctamente
  - Verificar que los datos persisten al recargar la página
  - Preguntar al usuario si hay dudas o problemas

- [ ] 6. Actualizar componentes de datos
  - [x] 6.1 Actualizar Employees.tsx
    - Eliminar imports de firebase/firestore
    - Eliminar listeners onSnapshot
    - Conectar con useAppStore para obtener empleados
    - Actualizar operaciones CRUD para usar métodos del store
    - Reemplazar serverTimestamp() con new Date()
    - _Requisitos: 5.1, 5.8, 5.9_

  - [ ] 6.2 Actualizar Attendance.tsx
    - Eliminar imports de firebase/firestore
    - Eliminar listeners onSnapshot
    - Conectar con useAppStore para obtener asistencias
    - Actualizar operaciones CRUD para usar métodos del store
    - Reemplazar serverTimestamp() con new Date()
    - _Requisitos: 5.2, 5.8, 5.9_

  - [ ] 6.3 Actualizar Payroll.tsx
    - Eliminar imports de firebase/firestore
    - Eliminar listeners onSnapshot
    - Conectar con useAppStore para obtener nóminas
    - Actualizar operaciones CRUD para usar métodos del store
    - Reemplazar serverTimestamp() con new Date()
    - Verificar que la generación de PDFs con jsPDF sigue funcionando
    - _Requisitos: 5.5, 5.8, 5.9, 6.1, 6.2, 6.4_

  - [ ] 6.4 Actualizar Reports.tsx
    - Eliminar imports de firebase/firestore
    - Eliminar listeners onSnapshot
    - Conectar con useAppStore para obtener datos de reportes
    - Actualizar lógica de agregación de datos para usar store local
    - _Requisitos: 5.6, 5.8, 5.9_

  - [ ] 6.5 Actualizar Dashboard.tsx
    - Eliminar imports de firebase/firestore
    - Eliminar listeners onSnapshot
    - Conectar con useAppStore para obtener datos del dashboard
    - Actualizar cálculos y métricas para usar datos locales
    - _Requisitos: 5.7, 5.8, 5.9_

  - [x] 6.6 Actualizar Sidebar.tsx para eliminar módulos no utilizados
    - Eliminar items de navegación para 'pedidos' y 'cotizaciones'
    - Actualizar array navItems para incluir solo: dashboard, empleados, asistencia, nomina, reportes
    - Verificar que la navegación funciona correctamente
    - _Requisitos: 10.1, 10.2_

- [ ] 7. Checkpoint - Verificar componentes actualizados
  - Asegurarse de que todos los componentes funcionan sin Firebase
  - Verificar que la navegación entre módulos funciona correctamente
  - Preguntar al usuario si hay dudas o problemas

- [ ] 8. Actualizar App.tsx y eliminar módulos no utilizados
  - [x] 8.1 Actualizar App.tsx
    - Eliminar imports de Orders y Quotations
    - Eliminar casos 'pedidos' y 'cotizaciones' del switch en renderModule()
    - Verificar que el routing funciona solo con módulos activos
    - _Requisitos: 10.1_

  - [x] 8.2 Eliminar componentes no utilizados
    - Eliminar archivo src/components/Orders.tsx
    - Eliminar archivo src/components/Quotations.tsx
    - _Requisitos: 10.1_

- [ ] 9. Limpiar archivos y dependencias de Firebase
  - [x] 9.1 Eliminar archivos de configuración Firebase
    - Eliminar src/lib/firebase.ts
    - Eliminar firebase-applet-config.json
    - Eliminar firebase-blueprint.json
    - Eliminar firestore.rules
    - _Requisitos: 1.1, 1.2, 1.3, 1.4_

  - [x] 9.2 Actualizar package.json
    - Eliminar dependencia "firebase"
    - Eliminar dependencia "@google/genai" si existe
    - Verificar que jsPDF y html2canvas están presentes
    - _Requisitos: 1.5, 9.2_

  - [ ] 9.3 Revisar y limpiar src/lib/utils.ts
    - Verificar si contiene imports de Firebase
    - Eliminar cualquier función que dependa de Firebase
    - Mantener funciones de utilidad independientes
    - _Requisitos: 7.1, 7.2, 7.3_

  - [ ] 9.4 Limpiar imports no utilizados en toda la aplicación
    - Buscar y eliminar cualquier import residual de firebase/*
    - Verificar que no hay referencias a módulos eliminados
    - _Requisitos: 1.7, 9.1, 9.5_

- [ ] 10. Configurar build para modo estático
  - [x] 10.1 Actualizar vite.config.ts
    - Configurar base: './' para rutas relativas
    - Verificar configuración de build para generación estática
    - Asegurar que los assets usan rutas relativas
    - _Requisitos: 8.7_

  - [ ] 10.2 Ejecutar build y verificar salida
    - Ejecutar npm run build
    - Verificar que no hay errores de compilación
    - Verificar que dist/ contiene index.html y assets
    - Buscar referencias a Firebase en archivos generados
    - _Requisitos: 1.6, 1.7, 8.1, 8.2, 8.3_

  - [ ]* 10.3 Probar aplicación en modo estático
    - Abrir dist/index.html directamente en navegador
    - Verificar que el login funciona
    - Verificar que las operaciones CRUD funcionan
    - Verificar que los datos persisten al recargar
    - Verificar en DevTools que no hay peticiones HTTP externas
    - _Requisitos: 8.4, 8.5, 8.6, 9.6_

- [ ] 11. Checkpoint final - Verificación completa
  - Asegurarse de que todos los tests pasan
  - Verificar que la aplicación funciona en modo estático
  - Verificar que no hay dependencias externas
  - Preguntar al usuario si hay dudas o necesita ajustes adicionales

## Notas

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido
- Cada tarea referencia requisitos específicos para trazabilidad
- Los checkpoints aseguran validación incremental del progreso
- La aplicación usa TypeScript como lenguaje de implementación
- Todos los datos se persisten en localStorage con claves prefijadas por 'arje_'
- Los usuarios hardcodeados son: admin/arje2024 y usuario/arje2024 (ambos con rol admin)
- Se eliminan los módulos de Pedidos y Cotizaciones según indicación del usuario
