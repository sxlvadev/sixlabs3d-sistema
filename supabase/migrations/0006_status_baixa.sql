-- Etapa 7: mudança de status + baixa automática de filamento
-- A baixa acontece quando o pedido chega em "pronto" (ou "entregue"), uma vez só.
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
    select filamento_id, sum(peso_g * quantidade) as gramas
      from pedido_itens
     where pedido_id = p_pedido and filamento_id is not null and peso_g > 0
     group by filamento_id
  loop
    perform ajustar_filamento(v_item.filamento_id, -v_item.gramas, 'Pedido #' || v_ped.numero, p_pedido);
  end loop;

  update pedidos set baixa_estoque_feita = true where id = p_pedido;
end $$;

create or replace function public.mudar_status_pedido(p_pedido uuid, p_status text)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  update pedidos
     set status = p_status,
         entregue_em = case when p_status = 'entregue' then coalesce(entregue_em, now()) else null end
   where id = p_pedido;
  if not found then raise exception 'Pedido não encontrado'; end if;
  perform baixar_filamento_pedido(p_pedido);
end $$;
