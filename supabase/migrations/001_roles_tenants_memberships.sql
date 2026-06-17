-- Roles, tenants and user memberships for Supabase.
-- Apply this after enabling Supabase Auth. Users must exist in auth.users before
-- assigning memberships by email.

create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum (
      'owner',
      'admin',
      'user',
      'capturista',
      'consulta',
      'empleado'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'membership_status') then
    create type public.membership_status as enum (
      'active',
      'invited',
      'disabled'
    );
  end if;
end $$;

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  domain text unique,
  plan text not null default 'starter' check (plan in ('local', 'starter', 'pro')),
  status text not null default 'active' check (status in ('active', 'paused', 'past_due')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null default 'empleado',
  status public.membership_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, user_id)
);

create index if not exists memberships_tenant_id_idx on public.memberships(tenant_id);
create index if not exists memberships_user_id_idx on public.memberships(user_id);
create index if not exists memberships_tenant_role_idx on public.memberships(tenant_id, role);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tenants_set_updated_at on public.tenants;
create trigger tenants_set_updated_at
before update on public.tenants
for each row execute function public.set_updated_at();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists memberships_set_updated_at on public.memberships;
create trigger memberships_set_updated_at
before update on public.memberships
for each row execute function public.set_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.current_user_role(p_tenant_id uuid)
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select m.role
  from public.memberships m
  where m.tenant_id = p_tenant_id
    and m.user_id = auth.uid()
    and m.status = 'active'
  limit 1;
$$;

create or replace function public.is_tenant_member(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    where m.tenant_id = p_tenant_id
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

create or replace function public.is_tenant_owner_or_admin(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role(p_tenant_id) in ('owner', 'admin');
$$;

create or replace function public.is_tenant_owner(p_tenant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_user_role(p_tenant_id) = 'owner';
$$;

create or replace function public.upsert_membership_by_email(
  p_tenant_slug text,
  p_email text,
  p_role public.app_role,
  p_status public.membership_status default 'active'
)
returns public.memberships
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_tenant_id uuid;
  v_user_id uuid;
  v_membership public.memberships;
begin
  select id into v_tenant_id
  from public.tenants
  where slug = p_tenant_slug;

  if v_tenant_id is null then
    raise exception 'Tenant slug not found: %', p_tenant_slug;
  end if;

  select id into v_user_id
  from auth.users
  where lower(email) = lower(p_email)
  limit 1;

  if v_user_id is null then
    raise exception 'Auth user email not found: %', p_email;
  end if;

  insert into public.memberships (tenant_id, user_id, role, status)
  values (v_tenant_id, v_user_id, p_role, p_status)
  on conflict (tenant_id, user_id) do update
  set
    role = excluded.role,
    status = excluded.status,
    updated_at = now()
  returning * into v_membership;

  return v_membership;
end;
$$;

alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;

drop policy if exists "tenants_select_member" on public.tenants;
create policy "tenants_select_member"
on public.tenants
for select
using (public.is_tenant_member(id));

drop policy if exists "tenants_update_owner" on public.tenants;
create policy "tenants_update_owner"
on public.tenants
for update
using (public.is_tenant_owner(id))
with check (public.is_tenant_owner(id));

drop policy if exists "profiles_select_self_or_same_tenant" on public.profiles;
create policy "profiles_select_self_or_same_tenant"
on public.profiles
for select
using (
  id = auth.uid()
  or exists (
    select 1
    from public.memberships mine
    join public.memberships theirs on theirs.tenant_id = mine.tenant_id
    where mine.user_id = auth.uid()
      and mine.status = 'active'
      and theirs.user_id = public.profiles.id
      and theirs.status = 'active'
  )
);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
on public.profiles
for update
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "memberships_select_member" on public.memberships;
create policy "memberships_select_member"
on public.memberships
for select
using (public.is_tenant_member(tenant_id));

drop policy if exists "memberships_insert_owner_or_admin" on public.memberships;
create policy "memberships_insert_owner_or_admin"
on public.memberships
for insert
with check (
  public.is_tenant_owner(tenant_id)
  or (
    public.current_user_role(tenant_id) = 'admin'
    and role <> 'owner'
  )
);

drop policy if exists "memberships_update_owner_or_admin" on public.memberships;
create policy "memberships_update_owner_or_admin"
on public.memberships
for update
using (
  public.is_tenant_owner(tenant_id)
  or (
    public.current_user_role(tenant_id) = 'admin'
    and role <> 'owner'
  )
)
with check (
  public.is_tenant_owner(tenant_id)
  or (
    public.current_user_role(tenant_id) = 'admin'
    and role <> 'owner'
  )
);

drop policy if exists "memberships_delete_owner" on public.memberships;
create policy "memberships_delete_owner"
on public.memberships
for delete
using (public.is_tenant_owner(tenant_id));

insert into public.tenants (name, slug, domain, plan, status)
values ('Arjé Pastelería', 'arje-pasteleria', 'local.arje', 'local', 'active')
on conflict (slug) do update
set
  name = excluded.name,
  domain = excluded.domain,
  plan = excluded.plan,
  status = excluded.status,
  updated_at = now();

-- After creating these users in Supabase Auth, run:
--
-- select public.upsert_membership_by_email(
--   'arje-pasteleria',
--   'daniel.matus.hdz@gmail.com',
--   'owner'
-- );
--
-- select public.upsert_membership_by_email(
--   'arje-pasteleria',
--   'bianipaolasl@gmail.com',
--   'admin'
-- );
