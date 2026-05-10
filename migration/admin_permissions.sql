-- =====================================================================
-- ADMIN PERMISSIONS — rode no SQL Editor do Supabase EXTERNO
-- Projeto: twmgmucyokzjufeuqcux
-- =====================================================================
-- Cria níveis de acesso (master, pro, vendedor) e a tabela que
-- guarda quais abas do admin cada nível pode acessar.
-- É idempotente (pode rodar várias vezes).
-- =====================================================================

-- 1) Coluna admin_level em user_roles
ALTER TABLE public.user_roles
  ADD COLUMN IF NOT EXISTS admin_level text NOT NULL DEFAULT 'master';

-- 2) Tabela de permissões por nível
CREATE TABLE IF NOT EXISTS public.admin_role_permissions (
  level text NOT NULL,
  tab_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (level, tab_key)
);

ALTER TABLE public.admin_role_permissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permissions viewable by everyone" ON public.admin_role_permissions;
CREATE POLICY "Permissions viewable by everyone"
ON public.admin_role_permissions
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Permissions can be inserted" ON public.admin_role_permissions;
CREATE POLICY "Permissions can be inserted"
ON public.admin_role_permissions
FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Permissions can be deleted" ON public.admin_role_permissions;
CREATE POLICY "Permissions can be deleted"
ON public.admin_role_permissions
FOR DELETE
USING (true);

-- 3) Seed inicial
INSERT INTO public.admin_role_permissions (level, tab_key) VALUES
  ('master','dashboard'),
  ('master','produtos'),
  ('master','pedidos'),
  ('master','banners'),
  ('master','mini-banners'),
  ('master','categorias'),
  ('master','marcas'),
  ('master','promocoes'),
  ('master','clientes'),
  ('master','manutencao'),
  ('master','usuarios'),
  ('master','logs'),
  ('master','financeiro'),
  ('master','permissoes'),
  ('master','pdv'),
  ('pro','dashboard'),
  ('pro','produtos'),
  ('pro','pedidos'),
  ('pro','clientes'),
  ('pro','financeiro'),
  ('pro','pdv'),
  ('vendedor','pedidos'),
  ('vendedor','pdv')
ON CONFLICT DO NOTHING;

-- 4) Recarrega cache do PostgREST
NOTIFY pgrst, 'reload schema';

-- Conferência
SELECT level, count(*) as tabs
FROM public.admin_role_permissions
GROUP BY level
ORDER BY level;
