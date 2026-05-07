-- =====================================================================
-- 02 — Tipos (ENUMs)
-- =====================================================================

do $$ begin
  create type public.order_status as enum
    ('pendente','pago','em_separacao','enviado','entregue');
exception when duplicate_object then null; end $$;
