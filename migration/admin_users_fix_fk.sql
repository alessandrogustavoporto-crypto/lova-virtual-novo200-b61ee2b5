-- =====================================================================
-- ADMIN USERS - Fix FK + auto-confirm + auto-promote a admin
-- Rode UMA VEZ no SQL Editor do seu Supabase externo:
-- https://supabase.com/dashboard/project/twmgmucyokzjufeuqcux/sql
--
-- O QUE ESSE SCRIPT FAZ:
-- 1) Cria tabela pending_admin_emails (fila de e-mails que viram admin).
-- 2) Remove a FK problematica em user_roles.
-- 3) Cria trigger em auth.users que, ao criar um usuario cujo e-mail esta
--    na fila:
--      a) confirma o e-mail automaticamente (email_confirmed_at = now())
--         => nao precisa de e-mail de confirmacao, evita rate limit.
--      b) insere role admin em user_roles.
--      c) remove o e-mail da fila.
-- 4) Confirma manualmente qualquer admin que ja foi criado mas ficou
--    sem confirmar o e-mail (one-shot fix do usuario travado).
--
-- E idempotente.
-- =====================================================================

-- 1) Fila de e-mails que devem virar admin
create table if not exists public.pending_admin_emails (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.pending_admin_emails enable row level security;

drop policy if exists "anyone can read pending" on public.pending_admin_emails;
drop policy if exists "anyone can insert pending" on public.pending_admin_emails;
drop policy if exists "anyone can delete pending" on public.pending_admin_emails;

create policy "anyone can read pending"
  on public.pending_admin_emails for select using (true);
create policy "anyone can insert pending"
  on public.pending_admin_emails for insert with check (true);
create policy "anyone can delete pending"
  on public.pending_admin_emails for delete using (true);

-- 2) Remove FK que estava quebrando
alter table public.user_roles
  drop constraint if exists user_roles_user_id_fkey;

-- 3) Funcao que confirma e-mail + promove a admin
create or replace function public.promote_pending_admin()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if exists (select 1 from public.pending_admin_emails where email = new.email) then
    -- a) confirma o e-mail automaticamente (so se ainda nao confirmado)
    update auth.users
      set email_confirmed_at = coalesce(email_confirmed_at, now()),
          confirmed_at       = coalesce(confirmed_at, now())
      where id = new.id;

    -- b) promove a admin
    insert into public.user_roles (user_id, role, email)
    values (new.id, 'admin', new.email)
    on conflict (user_id, role) do update set email = excluded.email;

    -- c) limpa a fila
    delete from public.pending_admin_emails where email = new.email;
  end if;
  return new;
end;
$$;

-- 4) Trigger em auth.users (apenas no INSERT - basta!)
drop trigger if exists trg_promote_pending_admin_insert on auth.users;
drop trigger if exists trg_promote_pending_admin_update on auth.users;

create trigger trg_promote_pending_admin_insert
  after insert on auth.users
  for each row execute function public.promote_pending_admin();

-- 5) Conserto pontual: confirma admins que ja foram criados mas estao
--    sem email_confirmed_at (o usuario travado que nao consegue logar).
update auth.users u
set email_confirmed_at = coalesce(u.email_confirmed_at, now()),
    confirmed_at       = coalesce(u.confirmed_at, now())
where exists (
  select 1 from public.user_roles r
  where r.user_id = u.id and r.role = 'admin'
)
and u.email_confirmed_at is null;

-- 6) Conferencia
select 'OK - triggers instaladas e admins existentes confirmados' as status;
