-- Run this once in the Supabase SQL Editor, after 2026-12-25-codigos-online.sql.
--
-- Lets the Dashboard's "Códigos Online" card mark a code as redeemed
-- (toggleable) instead of deleting it.

alter table public.codigos_online
  add column if not exists canjeado boolean not null default false;
