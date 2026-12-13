-- Controle de pagamento, foto/link do modelo no item e horas de impressão por dia (fila).

-- 1) Pagamentos recebidos de cada pedido (sinal, parcelas, quitação)
create table if not exists public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references public.pedidos(id) on delete cascade,
  valor numeric(10,2) not null check (valor > 0),
  forma text not null default 'pix' check (forma in ('pix', 'dinheiro', 'cartao', 'outro')),
  pago_em date not null,
  created_at timestamptz not null default now()
);
create index if not exists pagamentos_pedido_idx on public.pagamentos (pedido_id);

alter table public.pagamentos enable row level security;
drop policy if exists "usuario logado gerencia pagamentos" on public.pagamentos;
create policy "usuario logado gerencia pagamentos" on public.pagamentos
  for all to authenticated using (true) with check (true);

-- 2) Quantas horas por dia a impressora trabalha (previsão da fila)
alter table public.configuracoes
  add column if not exists horas_impressao_dia numeric(4,1) not null default 12;

-- 3) Foto e link do modelo no item (uso interno: não saem no PDF)
alter table public.pedido_itens
  add column if not exists foto_url text,
  add column if not exists link_modelo text;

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
                            peso_g, tempo_min, tempo_acabamento_min, filamento_id, cores, purga_g, variacoes, foto_url, link_modelo, custo_unitario, ordem)
  select v_id,
         nullif(i->>'produto_id', '')::uuid,
         i->>'descricao',
         (i->>'quantidade')::int,
         (i->>'preco_unitario')::numeric,
         coalesce((i->>'peso_g')::numeric, 0),
         coalesce((i->>'tempo_min')::int, 0),
         coalesce((i->>'tempo_acabamento_min')::int, 0),
         nullif(i->>'filamento_id', '')::uuid,
         case when jsonb_typeof(i->'cores') = 'array' then i->'cores' else '[]'::jsonb end,
         greatest(coalesce((i->>'purga_g')::numeric, 0), 0),
         case when jsonb_typeof(i->'variacoes') = 'array' then i->'variacoes' else '[]'::jsonb end,
         nullif(i->>'foto_url', ''),
         nullif(i->>'link_modelo', ''),
         coalesce((i->>'custo_unitario')::numeric, 0),
         ord
  from jsonb_array_elements(p_itens) with ordinality as t(i, ord);

  return v_id;
end $$;
