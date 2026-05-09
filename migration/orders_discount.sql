-- Adicionar campo de desconto na tabela orders (Supabase EXTERNO)
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS discount numeric NOT NULL DEFAULT 0;

NOTIFY pgrst, 'reload schema';
