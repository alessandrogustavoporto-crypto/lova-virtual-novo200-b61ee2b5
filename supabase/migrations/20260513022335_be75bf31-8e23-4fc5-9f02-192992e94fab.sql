CREATE TABLE IF NOT EXISTS public.admin_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  user_email text NOT NULL,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin logs viewable by all" ON public.admin_logs;
CREATE POLICY "Admin logs viewable by all"
  ON public.admin_logs FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin logs insertable by all" ON public.admin_logs;
CREATE POLICY "Admin logs insertable by all"
  ON public.admin_logs FOR INSERT
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_admin_logs_created_at
  ON public.admin_logs (created_at DESC);