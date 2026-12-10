-- Excluir pedido devolvendo ao estoque o filamento que ele já tinha baixado.
-- Soma as movimentações do pedido por rolo (saídas negativas) e lança a entrada contrária.
create or replace function public.excluir_pedido(p_pedido uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_ped record;
  v_mov record;
begin
  select id, numero into v_ped from pedidos where id = p_pedido for update;
  if v_ped.id is null then raise exception 'Pedido não encontrado'; end if;

  for v_mov in
    select m.filamento_id, sum(m.gramas) as gramas
      from movimentacoes_filamento m
      join filamentos f on f.id = m.filamento_id
     where m.pedido_id = p_pedido
     group by m.filamento_id
    having sum(m.gramas) < 0
  loop
    perform ajustar_filamento(v_mov.filamento_id, -v_mov.gramas, 'Estorno: pedido #' || v_ped.numero || ' excluído', p_pedido);
  end loop;

  delete from pedidos where id = p_pedido;
end $$;
