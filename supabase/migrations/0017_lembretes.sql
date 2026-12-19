-- Lembretes de clientes. Os automáticos são calculados na leitura a partir dos pedidos;
-- aqui ficam os criados pelo dono e o que foi adiado ou feito nos automáticos (pela chave).
create table if not exists public.lembretes (
  id uuid primary key default gen_random_uuid(),
  chave text unique,                                   -- automático: qual aviso é; null = criado pelo dono
  cliente_id uuid references public.clientes(id) on delete cascade,
  titulo text check (length(trim(titulo)) between 1 and 200),
  data date not null,
  feito_em timestamptz,
  created_at timestamptz not null default now(),
  check (chave is not null or (cliente_id is not null and titulo is not null))
);

alter table public.lembretes enable row level security;
drop policy if exists "usuario logado gerencia lembretes" on public.lembretes;
create policy "usuario logado gerencia lembretes" on public.lembretes
  for all to authenticated using (true) with check (true);

-- quais avisos automáticos estão ligados
alter table public.configuracoes
  add column if not exists lembrete_orcamento boolean not null default true,
  add column if not exists lembrete_pronto boolean not null default true,
  add column if not exists lembrete_posvenda boolean not null default true,
  add column if not exists lembrete_sumido boolean not null default false;
