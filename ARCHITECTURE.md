# Arquitectura Operativa

Este proyecto ya funciona como aplicacion local de nomina. La siguiente capa lo prepara para operar como sistema multi-tenant y, mas adelante, migrar a backend/base de datos sin cambiar el flujo de trabajo principal.

## Estado actual implementado

| Area | Estado | Implementacion actual |
| --- | --- | --- |
| Tenants | Base local | `Tenant` activo y storage separado por tenant. |
| Modulos | Implementado | Dashboard, empleados, asistencia, nomina, reportes y auditoria. |
| Dominios | Pendiente backend | El tenant ya tiene `slug` y `domain`; falta resolver subdominio/ruta en servidor. |
| Servicios reutilizables | Parcial | Helpers en `src/lib`; falta API/repositories server-side. |
| Seguridad | Base local | Permisos centralizados por rol; falta auth real, hashing y sesiones server-side. |
| Backups | Parcial | Export manual CSV/XLSX; falta job automatico y restore probado. |
| Permisos por rol | Base local | Roles SaaS `owner`, `admin`, `user`, `capturista`, `consulta` y `empleado` con permisos declarativos en `src/lib/permissions.ts`. |
| Jobs | Pendiente backend | Falta cola/cron para backups, reportes y limpieza. |
| Billing | Pendiente backend | El tenant tiene `plan`; falta proveedor, limites y ciclo de facturacion. |
| Logs | Base local | Auditoria local de crear/editar/importar/eliminar. |
| Aislamiento de datos | Base local | Keys de storage separadas por tenant. En produccion debe reforzarse con DB/RLS. |
| Despliegue | Parcial | Build Vite listo; falta hosting, dominios, envs y CI/CD. |
| Escalabilidad | Pendiente backend | `localStorage` no escala para multiusuario, concurrencia ni volumen. |
| "Yo no fui" | Base local | Pantalla de auditoria con actor, rol, entidad, fecha, before/after exportable. |

## Operacion pre-backend

La app incluye una fase operativa pensada para planes basicos de Supabase o almacenamiento limitado:

- Backup mensual completo en Excel antes de limpiar datos.
- Limpieza mensual enfocada solo en horarios/asistencias.
- Estados de asistencia configurables con horas pagables por defecto.
- Importacion/restauracion de horarios desde Excel, actualizando por empleado + fecha para evitar duplicados.
- Resumen mensual de asistencia y nomina para validar antes de respaldar.
- Guard local de acciones pesadas para evitar doble envio de exportaciones, importaciones, limpieza y guardado de nomina.

## Decision tecnica

La app conserva su modo local para no frenar la operacion diaria, pero ya incorpora conceptos que existen en una plataforma real:

- `tenant_id` en entidades de negocio.
- `Tenant` activo con `slug`, `domain`, `plan` y `status`.
- `Permission` por rol.
- Roles separados para propiedad SaaS (`owner`) y operacion del tenant (`admin`, `user`, `capturista`, `consulta`, `empleado`).
- `AuditLog` con actor, accion, entidad, fecha, resumen y snapshots `before`/`after`.
- Storage por tenant: `tenant_id + key`.

## Roles locales

| Rol | Uso previsto | Alcance |
| --- | --- | --- |
| `owner` | Dueño del sistema/SaaS. | Control total, tenant y billing. |
| `admin` | Jefa o responsable operativo. | Acceso completo al tenant sin propiedad SaaS/billing. |
| `user` | Administrativo interno. | Operacion de empleados, asistencia, nomina y reportes. |
| `capturista` | Captura de horarios/asistencias. | Lectura de empleados, escritura de asistencia y lectura de reportes. |
| `consulta` | Revisor/auditor. | Solo lectura operativa y auditoria. |
| `empleado` | Acceso futuro individual. | Vista minima hasta tener backend con alcance por empleado. |

En backend, estos roles deben vivir en `memberships` por tenant, no en la tabla global de usuarios.

## Siguiente fase recomendada

1. Crear backend/API.
   - Endpoints para empleados, asistencias, nominas, reportes y auditoria.
   - Validacion de permisos en servidor.
   - Sesiones seguras con cookies httpOnly.

2. Migrar datos a base de datos.
   - Tablas: `tenants`, `users`, `memberships`, `employees`, `attendance_records`, `payroll_runs`, `audit_logs`.
   - Indices por `tenant_id`.
   - Soft delete con `deleted_at` y `deleted_by`.

3. Aislamiento fuerte.
   - Toda query debe filtrar por `tenant_id`.
   - En Postgres, usar Row Level Security.
   - Audit log append-only para que no se borre desde la app normal.

4. Backups y restore.
   - Backup automatico diario.
   - Export mensual por tenant.
   - Prueba de restauracion programada.

5. Jobs.
   - Backups.
   - Reportes mensuales.
   - Alertas de pagos pendientes.
   - Limpieza de sesiones expiradas.

6. Billing.
   - Planes por tenant.
   - Limites por numero de empleados, usuarios y almacenamiento.
   - Estado `active`, `past_due`, `paused`.

7. Observabilidad.
   - Logs de servidor.
   - Errores frontend.
   - Metricas de uso por tenant.
   - Alertas de fallos de backup/job.

8. Despliegue.
   - Ambientes: local, staging, production.
   - Variables de entorno separadas.
   - CI con typecheck, build y pruebas.
   - Dominio principal y subdominios por tenant.

## Supabase RLS esperado

Cuando se migre a Supabase/Postgres, Row Level Security debe ser obligatorio en todas las tablas de negocio.

La base de roles/tenants/memberships esta documentada y preparada en `supabase/migrations/001_roles_tenants_memberships.sql`.

Tablas esperadas con `tenant_id`:

- `employees`
- `attendance_records`
- `attendance_statuses`
- `payroll_runs`
- `audit_logs`
- `monthly_backups`

Politica base:

- Un usuario solo puede leer/escribir filas de un `tenant_id` si existe una membresia activa en `memberships`.
- Los permisos por rol se validan en funciones/API antes de mutar datos.
- `audit_logs` debe ser append-only: permitir `insert`, permitir `select` a admins del tenant, bloquear `update` y `delete`.
- `attendance_statuses` debe filtrarse por tenant para que cada negocio tenga reglas salariales propias.
- Toda limpieza mensual debe ejecutarse dentro del tenant activo y registrar evento de auditoria.

Ejemplo conceptual de politica:

```sql
tenant_id in (
  select memberships.tenant_id
  from memberships
  where memberships.user_id = auth.uid()
    and memberships.status = 'active'
)
```

## Regla de oro para produccion

El frontend puede esconder botones, pero no debe ser la barrera de seguridad. La seguridad real vive en el backend: autenticacion, autorizacion, tenant isolation, auditoria append-only y backups restaurables.
