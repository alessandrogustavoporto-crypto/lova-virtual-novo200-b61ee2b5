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
  IF TG_OP = 'UPDATE'
     AND OLD.closed_at IS NOT NULL
     AND NEW.closed_at IS NULL
     AND COALESCE(NEW.opening_amount, 0) = COALESCE(OLD.opening_amount, 0) THEN
    RETURN NEW;
  END IF;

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