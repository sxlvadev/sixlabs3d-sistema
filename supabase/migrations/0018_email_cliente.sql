-- E-mail do cliente (opcional).
alter table public.clientes add column if not exists email text;
