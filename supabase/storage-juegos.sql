-- Storage bucket for game cover images uploaded from the admin "Juegos" view
-- (drag-and-drop in components/juegos/juego-form-modal.tsx). Not run
-- automatically — copy/paste into the Supabase SQL Editor.
--
-- Public read so /tienda (anon visitors) can display the images; writes
-- require an authenticated session, same access pattern as the `juegos`
-- table itself.

insert into storage.buckets (id, name, public)
values ('juegos', 'juegos', true)
on conflict (id) do nothing;

create policy "Public read juegos images"
on storage.objects for select
to public
using (bucket_id = 'juegos');

create policy "Authenticated upload juegos images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'juegos');

create policy "Authenticated update juegos images"
on storage.objects for update
to authenticated
using (bucket_id = 'juegos');

create policy "Authenticated delete juegos images"
on storage.objects for delete
to authenticated
using (bucket_id = 'juegos');
