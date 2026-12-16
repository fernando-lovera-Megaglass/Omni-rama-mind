-- Omni CRM · Biblioteca de productos (Configuración › Objetos › Productos y Configuración › Ventas › Productos)
-- Aplicar con: node scripts/apply-migration.mjs supabase/products.sql
-- (o pegando este archivo en el SQL Editor de Supabase). Idempotente: solo crea; no borra tablas ni datos.
--
-- products: el catálogo propio de Omni. Cada fila es un producto o servicio con su precio unitario de venta en
--   su moneda. Al agregar un elemento de pedido a un negocio se elige de esta lista y el precio se llena solo
--   (se puede cambiar); deal_line_items sigue guardando nombre, cantidad y precio de cada línea.
-- Misma seguridad que el resto de tablas de datos (supabase/rls_team.sql): solo los miembros activos del equipo
-- (public.is_team_member()), nunca la clave anónima. Sin semilla: la cuenta empieza sin productos.
-- Hecho por: Orlando Genaro Flores

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sku text not null default '',
  price numeric not null default 0,
  currency text not null default 'MXN',
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_name_idx on public.products (lower(name));

alter table public.products enable row level security;
do $$
begin
  if to_regprocedure('public.is_team_member()') is null then
    raise exception 'Aplica primero supabase/rls_team.sql (public.is_team_member() no existe)';
  end if;
  drop policy if exists "team access" on public.products;
  create policy "team access" on public.products for all to authenticated using (public.is_team_member()) with check (public.is_team_member());
end $$;
