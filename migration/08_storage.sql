-- =====================================================================
-- 08 — Storage: buckets e policies (idempotente)
-- =====================================================================

insert into storage.buckets (id, name, public)
values ('banners','banners', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('mini-banners','mini-banners', true)
on conflict (id) do nothing;

-- Policies de storage.objects (drop antes de recriar para ser idempotente)
drop policy if exists "Public read banner buckets"   on storage.objects;
drop policy if exists "Public insert banner buckets" on storage.objects;
drop policy if exists "Public update banner buckets" on storage.objects;
drop policy if exists "Public delete banner buckets" on storage.objects;

-- Leitura pública
create policy "Public read banner buckets"
  on storage.objects for select
  using (bucket_id in ('banners','mini-banners'));

-- Escrita / atualização / remoção (mesmo modelo permissivo do projeto atual)
create policy "Public insert banner buckets"
  on storage.objects for insert
  with check (bucket_id in ('banners','mini-banners'));

create policy "Public update banner buckets"
  on storage.objects for update
  using (bucket_id in ('banners','mini-banners'));

create policy "Public delete banner buckets"
  on storage.objects for delete
  using (bucket_id in ('banners','mini-banners'));
