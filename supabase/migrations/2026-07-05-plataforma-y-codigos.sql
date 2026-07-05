-- Run this once in the Supabase SQL Editor against your existing project
-- (the one with `juegos` already created from the old region-based schema).
-- Safe to run as a single script — it only alters/adds, never drops data.

-- 1. Rename `region` to `plataforma` and normalize existing values.
--    The admin form now offers a fixed dropdown ("Nintendo Switch" /
--    "Nintendo Switch 2"), so any old free-text value (e.g. "JP") is mapped
--    to "Nintendo Switch" as a safe default — edit individual rows after if
--    a game should actually be "Nintendo Switch 2".
alter table juegos rename column region to plataforma;
update juegos set plataforma = 'Nintendo Switch' where plataforma is null or plataforma not in ('Nintendo Switch', 'Nintendo Switch 2');

-- 2. New table: per-game stock of redemption/download codes. Not exposed to
--    `anon` at all (no select policy for it) — these are the actual codes
--    you sell, so only an authenticated admin session can read or write
--    them. `usado` will be set once a checkout/order flow exists to assign
--    a code to a sale; for now every code you add stays "Disponible".
create table codigos_juego (
  id uuid default gen_random_uuid() primary key,
  juego_id uuid references juegos(id) on delete cascade,
  codigo text not null,
  usado boolean not null default false,
  created_at timestamptz default now()
);

alter table codigos_juego enable row level security;
create policy "allow auth all" on codigos_juego for all to authenticated using (true) with check (true);
