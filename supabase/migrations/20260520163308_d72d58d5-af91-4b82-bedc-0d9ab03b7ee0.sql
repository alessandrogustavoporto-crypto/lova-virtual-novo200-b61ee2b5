CREATE OR REPLACE FUNCTION public.validate_cash_register_opening_amount()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  previous_closing numeric;
  registered_withdrawals numeric;
  min_opening numeric;
BEGIN
  SELECT cr.closing_amount
    INTO previous_closing
  FROM public.cash_registers cr
  WHERE cr.business_date < NEW.business_date
    AND cr.closing_amount IS NOT NULL
  ORDER BY cr.business_date DESC, cr.closed_at DESC NULLS LAST, cr.created_at DESC
  LIMIT 1;

  IF previous_closing IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(SUM(cw.amount), 0)
    INTO registered_withdrawals
  FROM public.cash_withdrawals cw
  WHERE cw.business_date = NEW.business_date
    AND (TG_OP = 'INSERT' OR cw.register_id = NEW.id);

  min_opening := GREATEST(0, previous_closing - registered_withdrawals);

  IF COALESCE(NEW.opening_amount, 0) < min_opening - 0.009 THEN
    RAISE EXCEPTION 'Troco inicial inválido: valor % menor que o mínimo permitido % (fechamento anterior % menos retiradas %). Registre uma retirada ou ajuste o troco inicial.',
      COALESCE(NEW.opening_amount, 0), min_opening, previous_closing, registered_withdrawals;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS validate_cash_register_opening_amount_trigger ON public.cash_registers;
CREATE TRIGGER validate_cash_register_opening_amount_trigger
BEFORE INSERT OR UPDATE OF opening_amount, closed_at, closing_amount ON public.cash_registers
FOR EACH ROW
EXECUTE FUNCTION public.validate_cash_register_opening_amount();

CREATE OR REPLACE FUNCTION public.validate_cash_withdrawal_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  affected_register_id uuid;
  affected_register public.cash_registers%ROWTYPE;
  previous_closing numeric;
  registered_withdrawals numeric;
  min_opening numeric;
BEGIN
  affected_register_id := COALESCE(NEW.register_id, OLD.register_id);

  SELECT *
    INTO affected_register
  FROM public.cash_registers cr
  WHERE cr.id = affected_register_id;

  IF affected_register.id IS NULL OR affected_register.closed_at IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  SELECT cr.closing_amount
    INTO previous_closing
  FROM public.cash_registers cr
  WHERE cr.business_date < affected_register.business_date
    AND cr.closing_amount IS NOT NULL
  ORDER BY cr.business_date DESC, cr.closed_at DESC NULLS LAST, cr.created_at DESC
  LIMIT 1;

  IF previous_closing IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  SELECT COALESCE(SUM(cw.amount), 0)
    INTO registered_withdrawals
  FROM public.cash_withdrawals cw
  WHERE cw.register_id = affected_register.id;

  min_opening := GREATEST(0, previous_closing - registered_withdrawals);

  IF COALESCE(affected_register.opening_amount, 0) < min_opening - 0.009 THEN
    RAISE EXCEPTION 'Não é possível alterar retiradas: o caixa fechado ficaria com troco inicial inválido. Reabra o caixa e corrija antes.';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS validate_cash_withdrawal_change_trigger ON public.cash_withdrawals;
CREATE TRIGGER validate_cash_withdrawal_change_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.cash_withdrawals
FOR EACH ROW
EXECUTE FUNCTION public.validate_cash_withdrawal_change();