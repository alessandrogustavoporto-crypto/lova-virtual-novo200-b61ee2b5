-- =====================================================
-- Tabela de logs do painel administrativo
-- Rode este SQL no SQL Editor do seu Supabase EXTERNO
-- =====================================================

CREATE TABLE IF NOT EXISTS public.admin_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email text NOT NULL,
  action text NOT NULL,            -- create, update, delete, login, status_change
  entity text NOT NULL,            -- produto, pedido, banner, etc.
  entity_id text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;

-- Apenas admins podem ler
DROP POLICY IF EXISTS "Admins podem ver logs" ON public.admin_logs;
CREATE POLICY "Admins podem ver logs"
  ON public.admin_logs FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Apenas admins podem inserir
DROP POLICY IF EXISTS "Admins podem inserir logs" ON public.admin_logs;
CREATE POLICY "Admins podem inserir logs"
  ON public.admin_logs FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX IF NOT EXISTS idx_admin_logs_created_at
  ON public.admin_logs (created_at DESC);
