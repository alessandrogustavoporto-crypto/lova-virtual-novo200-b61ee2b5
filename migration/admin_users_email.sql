-- =====================================================================
-- ADMIN USERS — adiciona coluna 'email' em user_roles
-- Rode UMA VEZ no SQL Editor do Supabase externo:
-- https://supabase.com/dashboard/project/twmgmucyokzjufeuqcux/sql
--
-- É idempotente: pode rodar várias vezes sem erro.
-- =====================================================================

-- 1) Adiciona a coluna email
alter table public.user_roles
  add column if not exists email text;

-- 2) Preenche emails dos admins já existentes a partir de auth.users
update public.user_roles r
set email = u.email
from auth.users u
where r.user_id = u.id
  and (r.email is null or r.email = '');

-- 3) Trigger pra preencher email automaticamente em novos inserts
create or replace function public.fill_user_role_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is null or new.email = '' then
    select email into new.email from auth.users where id = new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_fill_user_role_email on public.user_roles;
create trigger trg_fill_user_role_email
  before insert on public.user_roles
  for each row execute function public.fill_user_role_email();

-- 4) Conferência — deve listar admin@admin.com (e outros, se houver)
select email, role, created_at from public.user_roles where role = 'admin';
