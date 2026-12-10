-- Peças iguais em cores diferentes num item só: "variacoes" = [{ "filamento_id": uuid, "quantidade": int }].
-- Quando preenchido, a quantidade do item é a soma, e cada cor baixa (peso da cor principal × sua quantidade).
-- As "cores" extras (detalhes multicor) continuam valendo para todas as peças.
alter table public.pedido_itens
  add column if not exists purga_g numeric(10,1) not null default 0, -- caso a 0008 não tenha sido rodada
  add column if not exists variacoes jsonb not null default '[]'::jsonb;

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
                            peso_g, tempo_min, tempo_acabamento_min, filamento_id, cores, purga_g, variacoes, custo_unitario, ordem)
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
             (case when peso_g - purga_g > 0 then g_principal * f else peso_g end) * quantidade as gramas
        from fator
       where filamento_id is not null and jsonb_array_length(variacoes) = 0
      union all
      -- peças iguais em cores diferentes: cada cor leva a sua quantidade
      select nullif(v->>'filamento_id', '')::uuid,
             (case when peso_g - purga_g > 0 then g_principal * f else peso_g end) * coalesce((v->>'quantidade')::int, 0)
        from fator, jsonb_array_elements(fator.variacoes) v
      union all
      select nullif(c->>'filamento_id', '')::uuid, coalesce((c->>'peso_g')::numeric, 0) * fator.f * fator.quantidade
        from fator, jsonb_array_elements(fator.cores) c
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
