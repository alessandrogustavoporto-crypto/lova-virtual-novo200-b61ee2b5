-- =====================================================================
-- ADMIN AUTH SETUP — Roda no SQL Editor do Supabase externo
-- Projeto: twmgmucyokzjufeuqcux
-- =====================================================================
-- Este script:
--   1. Cria o enum public.app_role
--   2. Cria a tabela public.user_roles
--   3. Cria a função has_role() (security definer, evita recursão de RLS)
--   4. Habilita RLS na user_roles com policies seguras
--   5. Cria o usuário admin inicial (admin@admin.com / admin123)
--   6. Atribui o papel 'admin' ao usuário criado
--
-- É idempotente: pode ser executado várias vezes sem erro.
-- =====================================================================

-- =====================================================================
-- 0) DIAGNÓSTICO — rode estas queries ANTES e DEPOIS pra conferir.
--    Se a 1ª der erro "relation does not exist", a tabela ainda não
--    foi criada NESTE projeto — execute o restante do script abaixo.
-- =====================================================================
-- select count(*) as total_admins from public.user_roles where role = 'admin';
-- select u.email, r.role, r.created_at
--   from public.user_roles r
--   join auth.users u on u.id = r.user_id
--   order by r.created_at;

-- 1) ENUM de papéis
do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type public.app_role as enum ('admin', 'moderator', 'user');
  end if;
end$$;

-- 2) Tabela user_roles
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- 3) Função has_role (SECURITY DEFINER — evita recursão em policies)
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role = _role
  )
$$;

-- 4) RLS na user_roles
alter table public.user_roles enable row level security;

drop policy if exists "Users can view their own roles" on public.user_roles;
create policy "Users can view their own roles"
on public.user_roles
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Admins can view all roles" on public.user_roles;
create policy "Admins can view all roles"
on public.user_roles
for select
to authenticated
using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "Admins can manage roles" on public.user_roles;
create policy "Admins can manage roles"
on public.user_roles
for all
to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

-- 5) Cria o usuário admin inicial em auth.users
--    Email: admin@admin.com  |  Senha: admin123
do $$
declare
  v_user_id uuid;
begin
  select id into v_user_id from auth.users where email = 'admin@admin.com';

  if v_user_id is null then
    v_user_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email,
      encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token,
      email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      'admin@admin.com',
      crypt('admin123', gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{}'::jsonb,
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (
      id, user_id, identity_data, provider, provider_id,
      last_sign_in_at, created_at, updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      jsonb_build_object('sub', v_user_id::text, 'email', 'admin@admin.com'),
      'email',
      'admin@admin.com',
      now(), now(), now()
    );
  end if;

  -- 6) Garante o papel admin
  insert into public.user_roles (user_id, role)
  values (v_user_id, 'admin')
  on conflict (user_id, role) do nothing;
end$$;

-- Conferência
select u.email, r.role
from auth.users u
join public.user_roles r on r.user_id = u.id
where u.email = 'admin@admin.com';
