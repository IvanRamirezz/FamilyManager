-- Adds Stripe Checkout support to the existing compras/items_compra flow.
-- Run once in the Supabase SQL Editor. No RLS changes: this column is only
-- ever written by the buyer's browser (via crearCompra's existing anon
-- update policy, right after creating the order) or by server-only code
-- (app/api/create-checkout-session, app/api/stripe-webhook) using
-- supabaseAdmin.

alter table compras add column if not exists stripe_session_id text unique;
