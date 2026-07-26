-- Run this once in the Supabase SQL Editor.
--
-- /mis-compras and getComprasByUserId() now look up `compras` by `user_id`
-- for every request (see 2026-07-25-auth-clientes.sql for the column and
-- app/mis-compras/page.tsx for the query). Without an index that's a
-- sequential scan over the whole table as order volume grows.

create index if not exists compras_user_id_idx on compras (user_id);
