-- Captured once at /registro so checkout can skip asking for contact
-- info again on every purchase. Stored with its country-code prefix
-- concatenated (e.g. "+525512345678"), same convention as
-- compras.contacto_telefono.
alter table users
  add column if not exists telefono text;
