-- Etapa 2: parâmetros do sistema (linha única)
create table if not exists public.configuracoes (
  id boolean primary key default true check (id), -- garante uma linha só
  tarifa_kwh numeric(10,4) not null default 0.95,
  consumo_impressora_w numeric(10,2) not null default 150,
  desgaste_por_hora numeric(10,2) not null default 0.50,
  custo_hora_acabamento numeric(10,2) not null default 20,
  margem_falha_pct numeric(5,2) not null default 10,
  margem_lucro_padrao_pct numeric(6,2) not null default 100,
  estoque_minimo_g integer not null default 200,
  prazo_padrao_dias integer not null default 7,
  validade_orcamento_dias integer not null default 15,
  updated_at timestamptz not null default now()
);

insert into public.configuracoes (id) values (true) on conflict do nothing;

alter table public.configuracoes enable row level security;

drop policy if exists "usuario logado le" on public.configuracoes;
create policy "usuario logado le" on public.configuracoes
  for select to authenticated using (true);

drop policy if exists "usuario logado altera" on public.configuracoes;
create policy "usuario logado altera" on public.configuracoes
  for update to authenticated using (true) with check (true);
