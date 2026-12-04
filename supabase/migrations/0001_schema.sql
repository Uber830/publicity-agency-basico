-- ============================================================================
-- 0001_schema.sql · Básico Agencia Gráfica
-- Esquema, políticas RLS, roles de administración y bucket de archivos.
-- Aplica con:  supabase db push   (o pegando este archivo en el SQL Editor)
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Ajustes del sitio (marca, contacto, redes)
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  key         text primary key,
  value       jsonb        not null,
  updated_at  timestamptz  not null default now()
);

-- ---------------------------------------------------------------------------
-- Servicios de la agencia
-- ---------------------------------------------------------------------------
create table if not exists public.services (
  id           uuid primary key default gen_random_uuid(),
  slug         text unique not null,
  index_label  text        not null default '',
  title        text        not null,
  summary      text        not null,
  body         text        not null default '',
  chips        text[]      not null default '{}',
  checklist    text[]      not null default '{}',
  meta         jsonb      not null default '[]'::jsonb,
  image_url    text        not null default '',
  active       boolean     not null default true,
  sort_order   integer     not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Catálogo de productos
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  name        text        not null,
  slug        text unique not null,
  category    text        not null,
  price       integer     not null check (price >= 0),
  detail      text        not null default '',
  description text        not null default '',
  image_url   text        not null default '',
  images      text[]      not null default '{}',
  tags        text[]      not null default '{}',
  featured    boolean     not null default false,
  active      boolean     not null default true,
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_featured_idx on public.products (featured) where featured;
create index if not exists products_active_idx on public.products (active) where active;

-- ---------------------------------------------------------------------------
-- Cotizaciones recibidas
-- ---------------------------------------------------------------------------
create table if not exists public.quotes (
  id           uuid primary key default gen_random_uuid(),
  reference    text unique not null,
  tipo         text        not null,
  cantidad     text        not null,
  fecha        text        not null,
  detalle      text        not null default '',
  producto     text        not null default '',
  adicionales  text[]      not null default '{}',
  nombre       text        not null,
  empresa      text        not null default '',
  email        text        not null,
  telefono     text        not null default '',
  ciudad       text        not null default '',
  notas        text        not null default '',
  newsletter   boolean     not null default false,
  status       text        not null default 'nueva'
                 check (status in ('nueva', 'en_proceso', 'cotizada', 'descartada')),
  total_estimate integer   not null default 0,
  created_at   timestamptz not null default now()
);

create index if not exists quotes_status_idx on public.quotes (status);
create index if not exists quotes_created_idx on public.quotes (created_at desc);

-- ---------------------------------------------------------------------------
-- Líneas de la cotización
-- ---------------------------------------------------------------------------
create table if not exists public.quote_items (
  id         uuid primary key default gen_random_uuid(),
  quote_id   uuid    not null references public.quotes (id) on delete cascade,
  product_id uuid    references public.products (id) on delete set null,
  name       text    not null,
  category   text    not null default '',
  detail     text    not null default '',
  unit_price integer not null default 0,
  quantity   integer not null default 1 check (quantity > 0),
  subtotal   integer generated always as (unit_price * quantity) stored
);

create index if not exists quote_items_quote_idx on public.quote_items (quote_id);

-- ---------------------------------------------------------------------------
-- Archivos subidos (bitácora de los medios de Supabase Storage)
-- ---------------------------------------------------------------------------
create table if not exists public.media_assets (
  id          uuid primary key default gen_random_uuid(),
  bucket      text        not null default 'productos',
  path        text        not null,
  url         text        not null,
  alt         text        not null default '',
  size_bytes  bigint      not null default 0,
  content_type text       not null default '',
  uploaded_by uuid        references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

create index if not exists media_assets_created_idx on public.media_assets (created_at desc);

-- ---------------------------------------------------------------------------
-- Administradores
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text        not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Privilegios de los roles de Supabase
--
-- La CLI de Supabase aplica las migraciones con un rol propio cuyos permisos
-- por defecto no incluyen lectura ni escritura para anon, authenticated ni
-- service_role. Sin estos permisos la API responde "permission denied" y las
-- políticas de RLS ni siquiera llegan a evaluarse.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to anon, authenticated, service_role;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- Disparadores de updated_at
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

drop trigger if exists services_touch on public.services;
create trigger services_touch before update on public.services
  for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch on public.site_settings;
create trigger settings_touch before update on public.site_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.site_settings enable row level security;
alter table public.services      enable row level security;
alter table public.products      enable row level security;
alter table public.quotes        enable row level security;
alter table public.quote_items   enable row level security;
alter table public.media_assets  enable row level security;
alter table public.admins        enable row level security;

-- Lectura pública -------------------------------------------------------
drop policy if exists "site_settings: lectura pública" on public.site_settings;
create policy "site_settings: lectura pública" on public.site_settings
  for select using (true);

drop policy if exists "services: lectura pública" on public.services;
create policy "services: lectura pública" on public.services
  for select using (active = true);

drop policy if exists "products: lectura pública" on public.products;
create policy "products: lectura pública" on public.products
  for select using (active = true);

-- Cotizaciones: cualquiera las crea, solo el equipo las lee ------------
drop policy if exists "quotes: cualquiera inserta" on public.quotes;
create policy "quotes: cualquiera inserta" on public.quotes
  for insert with check (true);

drop policy if exists "quotes: solo administradores" on public.quotes;
create policy "quotes: solo administradores" on public.quotes
  for select to authenticated using (public.is_admin());

drop policy if exists "quotes: solo administradores editan" on public.quotes;
create policy "quotes: solo administradores editan" on public.quotes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "quote_items: solo administradores" on public.quote_items;
create policy "quote_items: solo administradores" on public.quote_items
  for select to authenticated using (public.is_admin());

-- Gestión del catálogo --------------------------------------------------
drop policy if exists "products: solo administradores escriben" on public.products;
create policy "products: solo administradores escriben" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "services: solo administradores escriben" on public.services;
create policy "services: solo administradores escriben" on public.services
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "settings: solo administradores escriben" on public.site_settings;
create policy "settings: solo administradores escriben" on public.site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "media: solo administradores" on public.media_assets;
create policy "media: solo administradores" on public.media_assets
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins: solo administradores" on public.admins;
create policy "admins: solo administradores" on public.admins
  for select to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Bucket de Storage para imágenes de productos y servicios
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'productos', 'productos', true, 10485760,
  array['image/jpeg','image/png','image/webp','image/avif','image/svg+xml']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "productos: lectura pública" on storage.objects;
create policy "productos: lectura pública" on storage.objects
  for select using (bucket_id = 'productos');

drop policy if exists "productos: solo administradores suben" on storage.objects;
create policy "productos: solo administradores suben" on storage.objects
  for insert to authenticated with check (bucket_id = 'productos' and public.is_admin());

drop policy if exists "productos: solo administradores borran" on storage.objects;
create policy "productos: solo administradores borran" on storage.objects
  for delete to authenticated using (bucket_id = 'productos' and public.is_admin());
