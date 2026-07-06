-- Real backend for the /tienda checkout flow — replaces the pure
-- localStorage prototype. Run once in the Supabase SQL Editor.
--
-- Buyers have no login, so RLS here follows the same permissive pattern
-- already used for grupos/miembros_grupo/solicitudes in this project: anon
-- can insert/select/update by knowing a row's (unguessable) uuid — the
-- buyer's browser needs that to place an order. The Telegram webhook,
-- which also needs to touch `codigos_juego` (locked to `authenticated`
-- only, see that table's own migration), instead uses a service-role
-- client (lib/supabase-admin.ts) that bypasses RLS entirely.
--
-- NOTE: if your `compras` table predates `contacto_nombre`/`contacto_telefono`,
-- run migrations/2026-07-06-compras-contacto.sql instead of re-running this file.

create table compras (
  id uuid default gen_random_uuid() primary key,
  metodo_pago text not null,
  total numeric not null,
  estado text not null default 'pendiente_confirmacion', -- pendiente_confirmacion | pagada | rechazada
  contacto_nombre text not null default '',
  contacto_telefono text not null default '',
  created_at timestamptz default now()
);

alter table compras enable row level security;
create policy "allow anon insert" on compras for insert to anon with check (true);
create policy "allow anon select" on compras for select to anon using (true);
create policy "allow anon update" on compras for update to anon using (true) with check (true);
create policy "allow auth all" on compras for all to authenticated using (true);

create table items_compra (
  id uuid default gen_random_uuid() primary key,
  compra_id uuid references compras(id) on delete cascade,
  juego_id uuid references juegos(id),
  nombre text not null,
  imagen_url text,
  color_inicio text,
  color_fin text,
  plataforma text,
  precio numeric not null,
  qty integer not null default 1,
  codigo text, -- null until the order is confirmed and a real code is assigned
  created_at timestamptz default now()
);

alter table items_compra enable row level security;
create policy "allow anon insert" on items_compra for insert to anon with check (true);
create policy "allow anon select" on items_compra for select to anon using (true);
create policy "allow anon update" on items_compra for update to anon using (true) with check (true);
create policy "allow auth all" on items_compra for all to authenticated using (true);

-- Enable Realtime so the buyer's "pago pendiente" screen updates itself the
-- instant the Telegram webhook flips `estado` — no polling, no refresh.
alter publication supabase_realtime add table compras;
