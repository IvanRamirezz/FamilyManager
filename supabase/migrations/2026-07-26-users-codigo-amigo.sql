-- Nintendo Switch friend code, editable from /cuenta. Format enforced at
-- the application layer (SW-1234-5678-9012), not via a DB constraint.
alter table users
  add column if not exists codigo_amigo text;
