ALTER TABLE public.banners
  ADD COLUMN IF NOT EXISTS page text NOT NULL DEFAULT 'home',
  ADD COLUMN IF NOT EXISTS brand text;

CREATE INDEX IF NOT EXISTS idx_banners_page ON public.banners(page);
CREATE INDEX IF NOT EXISTS idx_banners_brand ON public.banners(brand);