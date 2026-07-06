-- Run this once in the Supabase SQL Editor.
--
-- Checkout now asks the buyer for their name and phone number before
-- "Ya realicé mi pago", so the admin can reach them directly from the
-- Telegram order notification (see app/api/notify-telegram-compra/route.ts)
-- instead of only finding out who they are after they message support.

alter table compras add column contacto_nombre text not null default '';
alter table compras add column contacto_telefono text not null default '';
