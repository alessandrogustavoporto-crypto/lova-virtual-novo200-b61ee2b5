-- =====================================================================
-- 06 — Row Level Security + Policies (idênticas ao projeto atual)
-- Script IDEMPOTENTE: pode ser reexecutado sem erro.
-- Cada policy é removida (DROP POLICY IF EXISTS) antes de ser recriada,
-- pois o PostgreSQL não suporta "CREATE POLICY IF NOT EXISTS".
-- =====================================================================

-- Habilitar RLS (idempotente)
alter table public.banners              enable row level security;
alter table public.brands               enable row level security;
alter table public.categories           enable row level security;
alter table public.customers            enable row level security;
alter table public.products             enable row level security;
alter table public.product_variations   enable row level security;
alter table public.cart_items           enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.mini_banners         enable row level security;
alter table public.maintenance_settings enable row level security;

-- ---------- BANNERS ----------
drop policy if exists "Banners are viewable by everyone" on public.banners;
drop policy if exists "Banners can be inserted"          on public.banners;
drop policy if exists "Banners can be updated"           on public.banners;
drop policy if exists "Banners can be deleted"           on public.banners;
create policy "Banners are viewable by everyone" on public.banners for select using (true);
create policy "Banners can be inserted"          on public.banners for insert with check (true);
create policy "Banners can be updated"           on public.banners for update using (true);
create policy "Banners can be deleted"           on public.banners for delete using (true);

-- ---------- BRANDS ----------
drop policy if exists "Brands are viewable by everyone" on public.brands;
drop policy if exists "Brands can be inserted"          on public.brands;
drop policy if exists "Brands can be updated"           on public.brands;
drop policy if exists "Brands can be deleted"           on public.brands;
create policy "Brands are viewable by everyone" on public.brands for select using (true);
create policy "Brands can be inserted"          on public.brands for insert with check (true);
create policy "Brands can be updated"           on public.brands for update using (true);
create policy "Brands can be deleted"           on public.brands for delete using (true);

-- ---------- CATEGORIES ----------
drop policy if exists "Categories are viewable by everyone" on public.categories;
drop policy if exists "Categories can be inserted"          on public.categories;
drop policy if exists "Categories can be updated"           on public.categories;
drop policy if exists "Categories can be deleted"           on public.categories;
create policy "Categories are viewable by everyone" on public.categories for select using (true);
create policy "Categories can be inserted"          on public.categories for insert with check (true);
create policy "Categories can be updated"           on public.categories for update using (true);
create policy "Categories can be deleted"           on public.categories for delete using (true);

-- ---------- MINI_BANNERS ----------
drop policy if exists "Mini banners are viewable by everyone" on public.mini_banners;
drop policy if exists "Mini banners can be inserted"          on public.mini_banners;
drop policy if exists "Mini banners can be updated"           on public.mini_banners;
drop policy if exists "Mini banners can be deleted"           on public.mini_banners;
create policy "Mini banners are viewable by everyone" on public.mini_banners for select using (true);
create policy "Mini banners can be inserted"          on public.mini_banners for insert with check (true);
create policy "Mini banners can be updated"           on public.mini_banners for update using (true);
create policy "Mini banners can be deleted"           on public.mini_banners for delete using (true);

-- ---------- PRODUCTS ----------
drop policy if exists "Products are viewable by everyone"   on public.products;
drop policy if exists "Products are insertable by everyone" on public.products;
drop policy if exists "Products are updatable by everyone"  on public.products;
drop policy if exists "Products are deletable by everyone"  on public.products;
create policy "Products are viewable by everyone"   on public.products for select using (true);
create policy "Products are insertable by everyone" on public.products for insert with check (true);
create policy "Products are updatable by everyone"  on public.products for update using (true);
create policy "Products are deletable by everyone"  on public.products for delete using (true);

-- ---------- PRODUCT_VARIATIONS ----------
drop policy if exists "Variations are viewable by everyone"   on public.product_variations;
drop policy if exists "Variations are insertable by everyone" on public.product_variations;
drop policy if exists "Variations are updatable by everyone"  on public.product_variations;
drop policy if exists "Variations are deletable by everyone"  on public.product_variations;
create policy "Variations are viewable by everyone"   on public.product_variations for select using (true);
create policy "Variations are insertable by everyone" on public.product_variations for insert with check (true);
create policy "Variations are updatable by everyone"  on public.product_variations for update using (true);
create policy "Variations are deletable by everyone"  on public.product_variations for delete using (true);

-- ---------- CUSTOMERS (sem DELETE) ----------
drop policy if exists "Customers are viewable by everyone" on public.customers;
drop policy if exists "Customers can insert"               on public.customers;
drop policy if exists "Customers can update own"           on public.customers;
create policy "Customers are viewable by everyone" on public.customers for select using (true);
create policy "Customers can insert"               on public.customers for insert with check (true);
create policy "Customers can update own"           on public.customers for update using (true);

-- ---------- ORDERS (sem DELETE) ----------
drop policy if exists "Orders are viewable by everyone" on public.orders;
drop policy if exists "Orders can be inserted"          on public.orders;
drop policy if exists "Orders can be updated"           on public.orders;
create policy "Orders are viewable by everyone" on public.orders for select using (true);
create policy "Orders can be inserted"          on public.orders for insert with check (true);
create policy "Orders can be updated"           on public.orders for update using (true);

-- ---------- ORDER_ITEMS (apenas SELECT/INSERT) ----------
drop policy if exists "Order items are viewable by everyone" on public.order_items;
drop policy if exists "Order items can be inserted"          on public.order_items;
create policy "Order items are viewable by everyone" on public.order_items for select using (true);
create policy "Order items can be inserted"          on public.order_items for insert with check (true);

-- ---------- CART_ITEMS (escopo por usuário autenticado) ----------
drop policy if exists "Users can view own cart items"   on public.cart_items;
drop policy if exists "Users can insert own cart items" on public.cart_items;
drop policy if exists "Users can update own cart items" on public.cart_items;
drop policy if exists "Users can delete own cart items" on public.cart_items;
create policy "Users can view own cart items" on public.cart_items
  for select using (exists (
    select 1 from public.customers c
    where c.id = cart_items.customer_id and c.user_id = auth.uid()
  ));
create policy "Users can insert own cart items" on public.cart_items
  for insert with check (exists (
    select 1 from public.customers c
    where c.id = cart_items.customer_id and c.user_id = auth.uid()
  ));
create policy "Users can update own cart items" on public.cart_items
  for update using (exists (
    select 1 from public.customers c
    where c.id = cart_items.customer_id and c.user_id = auth.uid()
  ));
create policy "Users can delete own cart items" on public.cart_items
  for delete using (exists (
    select 1 from public.customers c
    where c.id = cart_items.customer_id and c.user_id = auth.uid()
  ));

-- ---------- MAINTENANCE_SETTINGS (sem DELETE) ----------
drop policy if exists "Maintenance is viewable by everyone" on public.maintenance_settings;
drop policy if exists "Maintenance can be inserted"         on public.maintenance_settings;
drop policy if exists "Maintenance can be updated"          on public.maintenance_settings;
create policy "Maintenance is viewable by everyone" on public.maintenance_settings for select using (true);
create policy "Maintenance can be inserted"         on public.maintenance_settings for insert with check (true);
create policy "Maintenance can be updated"          on public.maintenance_settings for update using (true);
