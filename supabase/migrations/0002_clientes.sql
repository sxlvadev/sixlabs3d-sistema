-- Etapa 3: clientes
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) > 0),
  whatsapp text, -- só dígitos, com DDD (ex.: 98987710974)
  tipo text not null default 'PF' check (tipo in ('PF', 'PJ')),
  cnpj text,     -- só dígitos
  observacoes text,
  created_at timestamptz not null default now()
);

create index if not exists clientes_nome_idx on public.clientes (lower(nome));

alter table public.clientes enable row level security;

create policy "usuario logado gerencia clientes" on public.clientes
  for all to authenticated using (true) with check (true);
