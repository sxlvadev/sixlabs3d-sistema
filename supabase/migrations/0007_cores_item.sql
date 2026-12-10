-- Itens com mais de uma cor: "cores" guarda as cores extras de UMA peça,
-- [{ "filamento_id": uuid, "peso_g": number }]. O peso_g do item continua sendo o peso TOTAL da peça;
-- a cor principal (filamento_id) fica com o que sobra (peso_g - soma das extras).
alter table public.pedido_itens
  add column if not exists cores jsonb not null default '[]'::jsonb;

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
                            peso_g, tempo_min, tempo_acabamento_min, filamento_id, cores, custo_unitario, ordem)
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
         coalesce((i->>'custo_unitario')::numeric, 0),
         ord
  from jsonb_array_elements(p_itens) with ordinality as t(i, ord);

  return v_id;
end $$;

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
    with partes as (
      -- cor principal: peso total menos as cores extras
      select i.filamento_id,
             greatest(i.peso_g - coalesce((select sum((c->>'peso_g')::numeric) from jsonb_array_elements(i.cores) c), 0), 0) * i.quantidade as gramas
        from pedido_itens i
       where i.pedido_id = p_pedido and i.filamento_id is not null
      union all
      -- cores extras
      select nullif(c->>'filamento_id', '')::uuid, coalesce((c->>'peso_g')::numeric, 0) * i.quantidade
        from pedido_itens i, jsonb_array_elements(i.cores) c
       where i.pedido_id = p_pedido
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
