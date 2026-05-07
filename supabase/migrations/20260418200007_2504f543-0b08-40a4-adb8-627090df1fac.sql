CREATE TABLE public.maintenance_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  enabled BOOLEAN NOT NULL DEFAULT false,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  message TEXT DEFAULT 'Estamos em manutenção. Voltaremos em breve!',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.maintenance_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Maintenance is viewable by everyone"
ON public.maintenance_settings FOR SELECT USING (true);

CREATE POLICY "Maintenance can be inserted"
ON public.maintenance_settings FOR INSERT WITH CHECK (true);

CREATE POLICY "Maintenance can be updated"
ON public.maintenance_settings FOR UPDATE USING (true);

CREATE TRIGGER update_maintenance_settings_updated_at
BEFORE UPDATE ON public.maintenance_settings
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.maintenance_settings;
ALTER TABLE public.maintenance_settings REPLICA IDENTITY FULL;

INSERT INTO public.maintenance_settings (enabled, message) VALUES (false, 'Estamos em manutenção. Voltaremos em breve!');