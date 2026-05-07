-- 1) products.has_variations
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS has_variations boolean NOT NULL DEFAULT false;

-- 2) product_variations
CREATE TABLE IF NOT EXISTS public.product_variations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name text NOT NULL,
  price numeric,
  promo_price numeric,
  sku text,
  in_stock boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_variations_product_id
  ON public.product_variations(product_id);

ALTER TABLE public.product_variations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Variations are viewable by everyone" ON public.product_variations;
CREATE POLICY "Variations are viewable by everyone"
  ON public.product_variations FOR SELECT USING (true);

DROP POLICY IF EXISTS "Variations are insertable by everyone" ON public.product_variations;
CREATE POLICY "Variations are insertable by everyone"
  ON public.product_variations FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Variations are updatable by everyone" ON public.product_variations;
CREATE POLICY "Variations are updatable by everyone"
  ON public.product_variations FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Variations are deletable by everyone" ON public.product_variations;
CREATE POLICY "Variations are deletable by everyone"
  ON public.product_variations FOR DELETE USING (true);

DROP TRIGGER IF EXISTS update_product_variations_updated_at ON public.product_variations;
CREATE TRIGGER update_product_variations_updated_at
  BEFORE UPDATE ON public.product_variations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 3) cart_items.variation_id + unique constraint
ALTER TABLE public.cart_items
  ADD COLUMN IF NOT EXISTS variation_id uuid REFERENCES public.product_variations(id) ON DELETE CASCADE;

-- Drop legacy unique on (customer_id, product_id) if exists, add new composite
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.cart_items'::regclass AND contype = 'u'
  LOOP
    EXECUTE format('ALTER TABLE public.cart_items DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS cart_items_customer_product_variation_uniq
  ON public.cart_items (customer_id, product_id, COALESCE(variation_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- 4) order_items.variation_id + variation_name
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS variation_id uuid,
  ADD COLUMN IF NOT EXISTS variation_name text;
