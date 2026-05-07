-- =====================================================================
-- 05 — Triggers de updated_at em todas as tabelas com esse campo
-- =====================================================================

do $$
declare t text;
begin
  foreach t in array array[
    'banners','brands','categories','customers','products',
    'product_variations','cart_items','orders','mini_banners','maintenance_settings'
  ]
  loop
    execute format(
      'drop trigger if exists set_updated_at on public.%I;
       create trigger set_updated_at before update on public.%I
       for each row execute function public.update_updated_at_column();',
      t, t
    );
  end loop;
end $$;
