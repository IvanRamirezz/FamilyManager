-- Customer accounts. Lock it down completely: password_hash must never be
-- reachable with the anon key. All access goes through the service-role
-- client (lib/supabase-admin.ts), same pattern as codigos_juego.
create table if not exists public.users (
  id uuid default gen_random_uuid() primary key,
  email text not null,
  password_hash text not null,
  name text,
  created_at timestamptz default now()
);

alter table users enable row level security;
-- Deliberately no policies for anon/authenticated.

create unique index if not exists users_email_lower_idx
  on public.users (lower(email));

-- Links a paid order to the account that was logged in when it was placed.
-- Nullable: anonymous/legacy orders keep working.
alter table compras
  add column if not exists user_id uuid references public.users(id);
