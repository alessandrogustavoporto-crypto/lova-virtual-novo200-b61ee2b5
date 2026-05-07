-- Garante unicidade por cliente+produto+variação para que upsert funcione.
-- Como variation_id pode ser NULL, criamos dois índices parciais.
CREATE UNIQUE INDEX IF NOT EXISTS cart_items_unique_with_variation
  ON public.cart_items (customer_id, product_id, variation_id)
  WHERE variation_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS cart_items_unique_no_variation
  ON public.cart_items (customer_id, product_id)
  WHERE variation_id IS NULL;