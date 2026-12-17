-- Peças por bandeja: quando várias peças saem juntas numa impressão (ex.: 25 chaveiros por bandeja),
-- peso, cores, purga e tempo de impressão do item passam a ser os da bandeja inteira.
-- Por peça = valor da bandeja ÷ peças por bandeja. Tempo da fila = bandejas (arredondado para cima) × tempo.
-- Itens que já existem ficam com 1 (uma peça por impressão), então nada muda neles.
alter table public.pedido_itens
  add column if not exists pecas_por_bandeja integer not null default 1
  check (pecas_por_bandeja >= 1);

-- peso da bandeja vem do fatiador com 2 casas (ex.: 94,95 g)
alter table public.pedido_itens alter column peso_g type numeric(10,2);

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

  insert into pedido_itens (pedido_id, produto_id, descricao, quantidade, preco_unitario, preco_manual,
                            peso_g, tempo_min, tempo_acabamento_min, pecas_por_bandeja, filamento_id, cores, purga_g, variacoes, foto_url, link_modelo, custo_unitario, ordem)
  select v_id,
         nullif(i->>'produto_id', '')::uuid,
         i->>'descricao',
         (i->>'quantidade')::int,
         (i->>'preco_unitario')::numeric,
         coalesce((i->>'preco_manual')::boolean, true),
         coalesce((i->>'peso_g')::numeric, 0),
         coalesce((i->>'tempo_min')::int, 0),
         coalesce((i->>'tempo_acabamento_min')::int, 0),
         greatest(coalesce((i->>'pecas_por_bandeja')::int, 1), 1),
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

-- Baixa de estoque: o peso da bandeja se divide entre as peças dela
create or replace function public.baixar_filamento_pedido(p_pedido uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_ped record;
  v_item record;
begin
  select id, numero, status, baixa_estoque_feita into v_ped
    from pedidos where id = p_pedido for update;
  if v_ped.id is null then raise exception 'Pedido não encontrado'; end if;
  if v_ped.baixa_estoque_feita or v_ped.status not in ('pronto', 'entregue') then return; end if;

  for v_item in
    with base as (
      select i.*,
             coalesce((select sum((c->>'peso_g')::numeric) from jsonb_array_elements(i.cores) c), 0) as g_extras
        from pedido_itens i
       where i.pedido_id = p_pedido
    ),
    fator as (
      -- espalha a purga: cada cor ganha (peso total / peso sem purga)
      select b.*,
             greatest(b.peso_g - b.g_extras - b.purga_g, 0) as g_principal,
             case when b.peso_g - b.purga_g > 0 then b.peso_g / (b.peso_g - b.purga_g) else 1 end as f
        from base b
    ),
    partes as (
      -- cor principal, quando todas as peças são da mesma cor
      select filamento_id,
             (case when peso_g - purga_g > 0 then g_principal * f else peso_g end) * quantidade / pecas_por_bandeja as gramas
        from fator
       where filamento_id is not null and jsonb_array_length(variacoes) = 0
      union all
      -- peças iguais em cores diferentes: cor principal de cada variação × sua quantidade
      select nullif(v->>'filamento_id', '')::uuid,
             (case when peso_g - purga_g > 0 then g_principal * f else peso_g end) * coalesce((v->>'quantidade')::int, 0) / pecas_por_bandeja
        from fator, jsonb_array_elements(fator.variacoes) v
      union all
      -- demais cores da peça, sem variações: o mesmo rolo para todas as peças
      select nullif(c->>'filamento_id', '')::uuid, coalesce((c->>'peso_g')::numeric, 0) * fator.f * fator.quantidade / fator.pecas_por_bandeja
        from fator, jsonb_array_elements(fator.cores) c
       where jsonb_array_length(fator.variacoes) = 0
      union all
      -- demais cores da peça, com variações: cada variação escolhe o rolo de cada cor (extras[k]);
      -- sem escolha, usa o rolo padrão daquela cor
      select coalesce(nullif(v->'extras'->>(c.k - 1)::int, '')::uuid, nullif(c.cor->>'filamento_id', '')::uuid),
             coalesce((c.cor->>'peso_g')::numeric, 0) * fator.f * coalesce((v->>'quantidade')::int, 0) / fator.pecas_por_bandeja
        from fator,
             jsonb_array_elements(fator.variacoes) v,
             jsonb_array_elements(fator.cores) with ordinality as c(cor, k)
    )
    select filamento_id, sum(gramas) as gramas
      from partes
     where filamento_id is not null and gramas > 0
     group by filamento_id
  loop
    perform ajustar_filamento(v_item.filamento_id, -v_item.gramas, 'Pedido #' || v_ped.numero, p_pedido);
  end loop;

  update pedidos set baixa_estoque_feita = true where id = p_pedido;
end $$;
