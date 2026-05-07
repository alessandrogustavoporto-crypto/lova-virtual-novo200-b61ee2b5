-- =====================================================================
-- 04 — Tabelas (estrutura idêntica ao banco atual)
-- =====================================================================

-- ---------------------------------------------------------------------
-- BANNERS
-- ---------------------------------------------------------------------
create table if not exists public.banners (
  id            uuid primary key default gen_random_uuid(),
  image_url     text not null,
  title         text,
  subtitle      text,
  cta_text      text,
  link          text,
  display_order integer not null default 0,
  active        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- BRANDS
-- ---------------------------------------------------------------------
create table if not exists public.brands (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  active        boolean not null default true,
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- CATEGORIES
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id            uuid primary key default gen_random_uuid(),
  key           text not null unique,
  label         text not null,
  icon          text not null default '📦',
  active        boolean not null default true,
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- CUSTOMERS  (FK para auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.customers (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references auth.users(id) on delete cascade,
  name                text not null,
  email               text not null,
  phone               text,
  cpf_cnpj            text,
  cro                 text,
  address_street      text,
  address_complement  text,
  address_city        text,
  address_state       text,
  address_zip         text,
  blocked             boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create unique index if not exists idx_customers_cpf_cnpj_unique
  on public.customers (cpf_cnpj) where cpf_cnpj is not null;

-- ---------------------------------------------------------------------
-- PRODUCTS
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  description     text not null,
  price           numeric not null,
  promo_price     numeric,
  promo_expiry    date,
  category        text not null default 'consumo',
  brand           text not null,
  anvisa_code     text,
  in_stock        boolean not null default true,
  expiry_date     date,
  visible         boolean not null default true,
  has_variations  boolean not null default false,
  images          text[] not null default array['/placeholder.svg']::text[],
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- PRODUCT_VARIATIONS
-- ---------------------------------------------------------------------
create table if not exists public.product_variations (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products(id) on delete cascade,
  name          text not null,
  price         numeric,
  promo_price   numeric,
  sku           text,
  in_stock      boolean not null default true,
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_product_variations_product_id
  on public.product_variations (product_id);

-- ---------------------------------------------------------------------
-- CART_ITEMS
-- ---------------------------------------------------------------------
create table if not exists public.cart_items (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null,
  product_id   uuid not null,
  variation_id uuid references public.product_variations(id) on delete cascade,
  quantity     integer not null check (quantity > 0),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_cart_items_customer
  on public.cart_items (customer_id);

create unique index if not exists cart_items_customer_product_variation_uniq
  on public.cart_items (
    customer_id,
    product_id,
    coalesce(variation_id, '00000000-0000-0000-0000-000000000000'::uuid)
  );

-- ---------------------------------------------------------------------
-- ORDERS
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid references public.customers(id),
  customer_name  text not null,
  customer_email text not null,
  total          numeric not null,
  status         public.order_status not null default 'pendente',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- ORDER_ITEMS
-- ---------------------------------------------------------------------
create table if not exists public.order_items (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references public.orders(id) on delete cascade,
  product_id     uuid references public.products(id),
  product_name   text not null,
  variation_id   uuid,
  variation_name text,
  quantity       integer not null,
  unit_price     numeric not null,
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- MINI_BANNERS
-- ---------------------------------------------------------------------
create table if not exists public.mini_banners (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  image_url     text not null,
  link          text,
  active        boolean not null default true,
  display_order integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- MAINTENANCE_SETTINGS
-- ---------------------------------------------------------------------
create table if not exists public.maintenance_settings (
  id         uuid primary key default gen_random_uuid(),
  enabled    boolean not null default false,
  start_at   timestamptz,
  end_at     timestamptz,
  message    text default 'Estamos em manutenção. Voltaremos em breve!',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
