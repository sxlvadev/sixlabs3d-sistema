-- Etapa 6: pedidos e itens
create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  numero serial unique,
  cliente_id uuid references public.clientes(id) on delete restrict,
  status text not null default 'orcamento'
    check (status in ('orcamento', 'aprovado', 'produzindo', 'acabamento', 'pronto', 'entregue')),
  canal text not null default 'whatsapp'
    check (canal in ('instagram', 'shopee', 'whatsapp', 'outro')),
  data_entrega date,
  observacoes text,
  desconto numeric(10,2) not null default 0 check (desconto >= 0),
  baixa_estoque_feita boolean not null default false,
  entregue_em timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.pedido_itens (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete set null, -- null = item avulso
  descricao text not null,
  quantidade integer not null default 1 check (quantidade > 0),
  preco_unitario numeric(10,2) not null default 0 check (preco_unitario >= 0),
  peso_g numeric(10,1) not null default 0,
  tempo_min integer not null default 0,
  tempo_acabamento_min integer not null default 0,
  filamento_id uuid references public.filamentos(id) on delete set null,
  custo_unitario numeric(10,2) not null default 0, -- "foto" do custo no momento do pedido
  ordem integer not null default 0
);

create index if not exists pedido_itens_pedido_idx on public.pedido_itens (pedido_id, ordem);
create index if not exists pedidos_status_idx on public.pedidos (status, data_entrega);

alter table public.movimentacoes_filamento
  drop constraint if exists movimentacoes_filamento_pedido_id_fkey,
  add constraint movimentacoes_filamento_pedido_id_fkey
    foreign key (pedido_id) references public.pedidos(id) on delete set null;

alter table public.pedidos enable row level security;
alter table public.pedido_itens enable row level security;

create policy "usuario logado gerencia pedidos" on public.pedidos
  for all to authenticated using (true) with check (true);
create policy "usuario logado gerencia itens" on public.pedido_itens
  for all to authenticated using (true) with check (true);

-- Salva pedido + itens numa transação. p_pedido: campos do pedido (com "id" para editar);
-- p_itens: array de itens. Retorna o id do pedido.
create or replace function public.salvar_pedido(p_pedido jsonb, p_itens jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare v_id uuid := nullif(p_pedido->>'id', '')::uuid;
begin
  if v_id is null then
    insert into pedidos (cliente_id, status, canal, data_entrega, observacoes, desconto)
    values (
      nullif(p_pedido->>'cliente_id', '')::uuid,
      coalesce(p_pedido->>'status', 'orcamento'),
      coalesce(p_pedido->>'canal', 'whatsapp'),
      nullif(p_pedido->>'data_entrega', '')::date,
      nullif(p_pedido->>'observacoes', ''),
      coalesce((p_pedido->>'desconto')::numeric, 0)
    ) returning id into v_id;
  else
    update pedidos set
      cliente_id = nullif(p_pedido->>'cliente_id', '')::uuid,
      status = coalesce(p_pedido->>'status', status),
      canal = coalesce(p_pedido->>'canal', canal),
      data_entrega = nullif(p_pedido->>'data_entrega', '')::date,
      observacoes = nullif(p_pedido->>'observacoes', ''),
      desconto = coalesce((p_pedido->>'desconto')::numeric, 0)
    where id = v_id;
    if not found then raise exception 'Pedido não encontrado'; end if;
    delete from pedido_itens where pedido_id = v_id;
  end if;

  insert into pedido_itens (pedido_id, produto_id, descricao, quantidade, preco_unitario,
                            peso_g, tempo_min, tempo_acabamento_min, filamento_id, custo_unitario, ordem)
  select v_id,
         nullif(i->>'produto_id', '')::uuid,
         i->>'descricao',
         (i->>'quantidade')::int,
         (i->>'preco_unitario')::numeric,
         coalesce((i->>'peso_g')::numeric, 0),
         coalesce((i->>'tempo_min')::int, 0),
         coalesce((i->>'tempo_acabamento_min')::int, 0),
         nullif(i->>'filamento_id', '')::uuid,
         coalesce((i->>'custo_unitario')::numeric, 0),
         ord
  from jsonb_array_elements(p_itens) with ordinality as t(i, ord);

  return v_id;
end $$;
