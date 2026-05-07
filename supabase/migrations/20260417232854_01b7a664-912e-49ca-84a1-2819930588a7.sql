-- Create mini_banners table
CREATE TABLE public.mini_banners (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  image_url TEXT NOT NULL,
  link TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.mini_banners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Mini banners are viewable by everyone"
ON public.mini_banners FOR SELECT USING (true);

CREATE POLICY "Mini banners can be inserted"
ON public.mini_banners FOR INSERT WITH CHECK (true);

CREATE POLICY "Mini banners can be updated"
ON public.mini_banners FOR UPDATE USING (true);

CREATE POLICY "Mini banners can be deleted"
ON public.mini_banners FOR DELETE USING (true);

CREATE TRIGGER update_mini_banners_updated_at
BEFORE UPDATE ON public.mini_banners
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create storage bucket for mini banners
INSERT INTO storage.buckets (id, name, public)
VALUES ('mini-banners', 'mini-banners', true);

CREATE POLICY "Mini banner images are publicly accessible"
ON storage.objects FOR SELECT USING (bucket_id = 'mini-banners');

CREATE POLICY "Anyone can upload mini banner images"
ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'mini-banners');

CREATE POLICY "Anyone can update mini banner images"
ON storage.objects FOR UPDATE USING (bucket_id = 'mini-banners');

CREATE POLICY "Anyone can delete mini banner images"
ON storage.objects FOR DELETE USING (bucket_id = 'mini-banners');