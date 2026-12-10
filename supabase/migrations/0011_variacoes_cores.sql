-- Variações com todas as cores da peça: cada item de "variacoes" pode ter "extras",
-- a lista de rolos para as cores extras (na mesma ordem de "cores"). Ex.: 3 guitarras,
-- 1 rosa com detalhe branco e 2 pretas com detalhe dourado.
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
      -- peças iguais em cores diferentes: cor principal de cada variação × sua quantidade
      select nullif(v->>'filamento_id', '')::uuid,
             (case when peso_g - purga_g > 0 then g_principal * f else peso_g end) * coalesce((v->>'quantidade')::int, 0)
        from fator, jsonb_array_elements(fator.variacoes) v
      union all
      -- demais cores da peça, sem variações: o mesmo rolo para todas as peças
      select nullif(c->>'filamento_id', '')::uuid, coalesce((c->>'peso_g')::numeric, 0) * fator.f * fator.quantidade
        from fator, jsonb_array_elements(fator.cores) c
       where jsonb_array_length(fator.variacoes) = 0
      union all
      -- demais cores da peça, com variações: cada variação escolhe o rolo de cada cor (extras[k]);
      -- sem escolha, usa o rolo padrão daquela cor
      select coalesce(nullif(v->'extras'->>(c.k - 1)::int, '')::uuid, nullif(c.cor->>'filamento_id', '')::uuid),
             coalesce((c.cor->>'peso_g')::numeric, 0) * fator.f * coalesce((v->>'quantidade')::int, 0)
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
