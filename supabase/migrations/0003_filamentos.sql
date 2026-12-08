-- Etapa 4: filamentos e histórico de movimentações
create table if not exists public.filamentos (
  id uuid primary key default gen_random_uuid(),
  material text not null,            -- PLA, PETG, ABS, TPU...
  cor text not null,
  marca text,
  cor_hex text,                      -- bolinha de cor na lista (opcional)
  gramas_restantes numeric(10,1) not null default 0,
  preco_kg numeric(10,2) not null default 0 check (preco_kg >= 0),
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.movimentacoes_filamento (
  id uuid primary key default gen_random_uuid(),
  filamento_id uuid not null references public.filamentos(id) on delete cascade,
  pedido_id uuid,                    -- ligado na etapa de pedidos
  gramas numeric(10,1) not null,     -- + entrada / - saída
  motivo text not null,
  created_at timestamptz not null default now()
);

create index if not exists mov_filamento_idx on public.movimentacoes_filamento (filamento_id, created_at desc);

alter table public.filamentos enable row level security;
alter table public.movimentacoes_filamento enable row level security;

create policy "usuario logado gerencia filamentos" on public.filamentos
  for all to authenticated using (true) with check (true);
create policy "usuario logado gerencia movimentacoes" on public.movimentacoes_filamento
  for all to authenticated using (true) with check (true);

-- Ajusta o estoque e registra no histórico numa operação só
create or replace function public.ajustar_filamento(p_filamento uuid, p_gramas numeric, p_motivo text, p_pedido uuid default null)
returns numeric
language plpgsql
security invoker
set search_path = public
as $$
declare novo numeric;
begin
  update filamentos set gramas_restantes = gramas_restantes + p_gramas
   where id = p_filamento
   returning gramas_restantes into novo;
  if novo is null then raise exception 'Filamento não encontrado'; end if;
  insert into movimentacoes_filamento (filamento_id, pedido_id, gramas, motivo)
  values (p_filamento, p_pedido, p_gramas, p_motivo);
  return novo;
end $$;
