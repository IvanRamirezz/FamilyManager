-- Run this once in the Supabase SQL Editor.
--
-- Deleting a row from `juegos` fails once it's been sold at least once,
-- because `items_compra.juego_id` references it (see 2026-07-06-compras.sql)
-- and there's no `on delete` behavior on that FK. Rather than cascading the
-- delete (which would corrupt past orders' item history) or setting it null
-- (which would lose which game a past order was for), games are now
-- soft-deleted: `activo = false` hides them from the public /tienda catalog
-- while keeping the row — and every `items_compra` row that points at it —
-- intact.

alter table juegos add column activo boolean not null default true;
