-- Schema + seed reference for the `juegos` table (public /tienda catalog).
-- This is not run automatically — copy/paste into the Supabase SQL Editor.
--
-- To change a game's title, price, category or cover image later, edit the
-- rows in this table directly in Supabase (or re-run an UPDATE like the
-- example at the bottom). See components/tienda/types.ts for the shape
-- consumed by the frontend.
--
-- NOTE: if you already ran an earlier version of this file (with a `region`
-- column), don't re-run this — use migrations/2026-07-05-plataforma-y-codigos.sql
-- instead, which alters your existing table in place without dropping data.
--
-- NOTE: if your table predates the `activo` column, run
-- migrations/2026-07-06-juegos-activo.sql instead of re-running this file.

create table juegos (
  id uuid default gen_random_uuid() primary key,
  nombre text not null,
  categoria text not null,
  descripcion text,
  precio numeric not null,
  precio_original numeric,
  plataforma text,
  imagen_url text,
  color_inicio text,
  color_fin text,
  destacado boolean default false,
  orden integer default 0,
  activo boolean not null default true,
  created_at timestamptz default now()
);

alter table juegos enable row level security;
create policy "Allow all selects" on juegos for select to anon using (true);
create policy "allow auth all" on juegos for all to authenticated using (true);

-- Seed data. imagen_url is left null everywhere below, so every card falls
-- back to the color_inicio/color_fin gradient until real cover art exists.
insert into juegos (nombre, categoria, descripcion, precio, precio_original, plataforma, color_inicio, color_fin, destacado, orden) values
('Aurora Drift: Edición Definitiva', 'Aventura', 'Surca mundos de neón en el RPG de mundo abierto más aclamado del año. Incluye todos los DLC y el pase de expansión.', 599.00, null, 'Nintendo Switch', '#7c3aed', '#db2777', true, 1),
('Neon Circuit GP', 'Carreras', null, 399.00, 599.00, 'Nintendo Switch', '#22d3ee', '#2563eb', false, 2),
('Hollow Crown', 'Acción', null, 499.00, null, 'Nintendo Switch 2', '#b91c1c', '#3f0d0d', false, 3),
('Pixel Harvest', 'Simulación', null, 249.00, 349.00, 'Nintendo Switch', '#22c55e', '#065f46', false, 4),
('Starbound Tactics', 'Estrategia', null, 449.00, null, 'Nintendo Switch', '#4f46e5', '#1e1b4b', false, 5),
('Mystic Vale', 'Aventura', null, 349.00, null, 'Nintendo Switch', '#9333ea', '#4c1d95', false, 6),
('Ember Legion', 'Acción', null, 299.00, 499.00, 'Nintendo Switch 2', '#f97316', '#7c2d12', false, 7),
('Tide Runners', 'Carreras', null, 199.00, null, 'Nintendo Switch', '#2dd4bf', '#0e7490', false, 8);

-- Example: once you have a real cover image hosted somewhere, point a game
-- at it and the card/hero will render it instead of the gradient:
-- update juegos set imagen_url = 'https://.../aurora-drift.png' where nombre = 'Aurora Drift: Edición Definitiva';
