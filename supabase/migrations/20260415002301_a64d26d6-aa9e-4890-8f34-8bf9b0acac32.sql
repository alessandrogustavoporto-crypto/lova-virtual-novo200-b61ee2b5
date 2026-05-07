
-- Create categories table
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  label text NOT NULL,
  icon text NOT NULL DEFAULT '📦',
  active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Categories are viewable by everyone" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Categories can be inserted" ON public.categories FOR INSERT WITH CHECK (true);
CREATE POLICY "Categories can be updated" ON public.categories FOR UPDATE USING (true);
CREATE POLICY "Categories can be deleted" ON public.categories FOR DELETE USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default categories
INSERT INTO public.categories (key, label, icon, display_order) VALUES
  ('consumo', 'Material de Consumo', '🧤', 1),
  ('instrumental', 'Instrumental', '🔧', 2),
  ('equipamentos', 'Equipamentos', '⚙️', 3),
  ('ortodontia', 'Ortodontia / Endodontia', '🦷', 4);

-- Change products.category from enum to text
ALTER TABLE public.products ALTER COLUMN category TYPE text USING category::text;
ALTER TABLE public.products ALTER COLUMN category SET DEFAULT 'consumo';

-- Drop the enum type
DROP TYPE IF EXISTS public.product_category;
