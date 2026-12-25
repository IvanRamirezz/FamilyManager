-- Who owns each group (admin or Nancy), what the Nintendo subscription
-- cost for that group, and how much each member paid. Used by the
-- Grupos view to color groups by owner and to compute profit:
--   ganancia        = sum(miembros_grupo.monto) - grupos.costo_suscripcion
--   ganancia Nancy  = ganancia / 2   (only for propietario = 'nancy')
-- Existing groups default to 'admin' and a cost of 1238.

alter table public.grupos
  add column if not exists propietario text not null default 'admin'
    check (propietario in ('admin', 'nancy'));

alter table public.grupos
  add column if not exists costo_suscripcion numeric not null default 1238;

alter table public.miembros_grupo
  add column if not exists monto numeric not null default 0;
