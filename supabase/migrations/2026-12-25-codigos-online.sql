-- Run this once in the Supabase SQL Editor.
--
-- Shared list of ad-hoc "Nintendo Online" codes shown in the admin
-- Dashboard's "Códigos Online" card (components/dashboard/codigos-card.tsx).
-- Replaces the old per-browser localStorage list (key `fm_codigos_online`)
-- so every admin sees the same codes.
--
-- Like codigos_juego, there is deliberately NO anon policy: only a logged-in
-- admin (Supabase Auth session from /login) can read or write these.

create table if not exists public.codigos_online (
  id uuid default gen_random_uuid() primary key,
  codigo text not null,
  created_at timestamptz default now()
);

alter table public.codigos_online enable row level security;

drop policy if exists "allow auth all" on public.codigos_online;
create policy "allow auth all" on public.codigos_online
  for all to authenticated using (true) with check (true);
