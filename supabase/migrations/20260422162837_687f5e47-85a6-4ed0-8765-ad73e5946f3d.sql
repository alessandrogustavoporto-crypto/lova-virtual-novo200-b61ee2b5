CREATE TABLE public.cart_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_id UUID NOT NULL,
  product_id UUID NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (customer_id, product_id)
);

ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own cart items"
ON public.cart_items FOR SELECT
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.user_id = auth.uid()));

CREATE POLICY "Users can insert own cart items"
ON public.cart_items FOR INSERT
WITH CHECK (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.user_id = auth.uid()));

CREATE POLICY "Users can update own cart items"
ON public.cart_items FOR UPDATE
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.user_id = auth.uid()));

CREATE POLICY "Users can delete own cart items"
ON public.cart_items FOR DELETE
USING (EXISTS (SELECT 1 FROM public.customers c WHERE c.id = cart_items.customer_id AND c.user_id = auth.uid()));

CREATE INDEX idx_cart_items_customer ON public.cart_items(customer_id);

CREATE TRIGGER update_cart_items_updated_at
BEFORE UPDATE ON public.cart_items
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();