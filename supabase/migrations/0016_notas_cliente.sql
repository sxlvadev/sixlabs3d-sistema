-- Ficha do cliente: notas com data (as observações do cadastro continuam no cliente).
create table if not exists public.notas_cliente (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete cascade,
  texto text not null check (length(trim(texto)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists notas_cliente_idx on public.notas_cliente (cliente_id, created_at desc);

alter table public.notas_cliente enable row level security;
drop policy if exists "usuario logado gerencia notas" on public.notas_cliente;
create policy "usuario logado gerencia notas" on public.notas_cliente
  for all to authenticated using (true) with check (true);
