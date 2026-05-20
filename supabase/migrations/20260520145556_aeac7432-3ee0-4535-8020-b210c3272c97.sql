CREATE TABLE IF NOT EXISTS public.cash_registers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_date date NOT NULL UNIQUE,
  opening_amount numeric NOT NULL DEFAULT 0,
  closing_amount numeric,
  opened_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  opened_by_email text,
  closed_by_email text,
  notes text,
  auto_closed boolean NOT NULL DEFAULT false,
  totals jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cash_registers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cash registers viewable" ON public.cash_registers FOR SELECT USING (true);
CREATE POLICY "Cash registers insertable" ON public.cash_registers FOR INSERT WITH CHECK (true);
CREATE POLICY "Cash registers updatable" ON public.cash_registers FOR UPDATE USING (true);
CREATE POLICY "Cash registers deletable" ON public.cash_registers FOR DELETE USING (true);

DROP TRIGGER IF EXISTS set_updated_at ON public.cash_registers;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.cash_registers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.cash_withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  register_id uuid NOT NULL REFERENCES public.cash_registers(id) ON DELETE CASCADE,
  business_date date NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  notes text,
  created_by_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cash_withdrawals_register ON public.cash_withdrawals(register_id);
CREATE INDEX IF NOT EXISTS idx_cash_withdrawals_date ON public.cash_withdrawals(business_date);

ALTER TABLE public.cash_withdrawals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cash withdrawals viewable" ON public.cash_withdrawals FOR SELECT USING (true);
CREATE POLICY "Cash withdrawals insertable" ON public.cash_withdrawals FOR INSERT WITH CHECK (true);
CREATE POLICY "Cash withdrawals updatable" ON public.cash_withdrawals FOR UPDATE USING (true);
CREATE POLICY "Cash withdrawals deletable" ON public.cash_withdrawals FOR DELETE USING (true);