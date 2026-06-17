# Supabase: Tenants, Usuarios y Roles

Esta carpeta prepara el modelo SaaS para Supabase.

## Modelo

- `auth.users`: usuarios reales de Supabase Auth.
- `profiles`: perfil publico del usuario, sincronizado desde `auth.users`.
- `tenants`: negocios/clientes dentro del SaaS.
- `memberships`: une usuario + tenant + rol.

El rol no vive en `auth.users`; vive en `memberships` porque el permiso depende del tenant.

## Roles

| Rol | Uso |
| --- | --- |
| `owner` | Dueño del programa/SaaS o dueño principal del tenant. Puede administrar tenant y membresias owner. |
| `admin` | Acceso completo operativo para la jefa o responsable. No es owner del programa. |
| `user` | Administrativo con operacion amplia sin control de propiedad. |
| `capturista` | Captura asistencia/horarios. |
| `consulta` | Solo lectura operativa y auditoria. |
| `empleado` | Acceso minimo futuro por empleado. |

## Aplicar

1. En Supabase, crea los usuarios desde Auth.
2. Ejecuta `supabase/migrations/001_roles_tenants_memberships.sql`.
3. Asigna membresias:

```sql
select public.upsert_membership_by_email(
  'arje-pasteleria',
  'daniel.matus.hdz@gmail.com',
  'owner'
);

select public.upsert_membership_by_email(
  'arje-pasteleria',
  'bianipaolasl@gmail.com',
  'admin'
);
```

## Regla clave

El frontend puede mostrar u ocultar botones, pero Supabase debe validar el tenant y el rol con RLS y funciones SQL. Las tablas productivas deben usar `tenant_id` y filtrar con `public.is_tenant_member(tenant_id)`.
