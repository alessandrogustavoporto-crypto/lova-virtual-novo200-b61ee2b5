-- =====================================================================
-- 07 — Realtime (idempotente)
-- maintenance_settings é assinada via supabase.channel() no app.
-- =====================================================================

do $$
begin
  alter publication supabase_realtime add table public.maintenance_settings;
exception
  when duplicate_object then null;  -- tabela já está na publicação
  when undefined_object then
    -- publicação não existe (caso raro) — cria e adiciona
    create publication supabase_realtime for table public.maintenance_settings;
end $$;
