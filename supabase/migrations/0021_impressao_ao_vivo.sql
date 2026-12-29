-- Impressão ao vivo na fila: de qual pedido é cada impressão da Bambu e quantas bandejas já saíram.
alter table public.pedidos
  add column if not exists bandejas_feitas integer not null default 0 check (bandejas_feitas >= 0);

-- uma linha por impressão (o código vem da impressora)
create table if not exists public.impressoes (
  tarefa text primary key,
  arquivo text,
  pedido_id uuid references public.pedidos(id) on delete cascade,  -- null = não é de pedido
  resultado text check (resultado in ('certo', 'falhou')),         -- null = o dono ainda não conferiu
  created_at timestamptz not null default now()
);

alter table public.impressoes enable row level security;
drop policy if exists "usuario logado gerencia impressoes" on public.impressoes;
create policy "usuario logado gerencia impressoes" on public.impressoes
  for all to authenticated using (true) with check (true);

-- Confere uma impressão terminada: se deu certo, conta a bandeja uma vez só (toque duplo não conta duas)
create or replace function public.conferir_impressao(p_tarefa text, p_arquivo text, p_pedido uuid, p_certo boolean)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  insert into impressoes as i (tarefa, arquivo, pedido_id, resultado)
  values (p_tarefa, p_arquivo, p_pedido, case when p_certo then 'certo' else 'falhou' end)
  on conflict (tarefa) do update
    set pedido_id = excluded.pedido_id, resultado = excluded.resultado
    where i.resultado is null;
  if found and p_certo then
    update pedidos set bandejas_feitas = bandejas_feitas + 1 where id = p_pedido;
  end if;
end $$;
revoke execute on function public.conferir_impressao(text, text, uuid, boolean) from public, anon;
grant execute on function public.conferir_impressao(text, text, uuid, boolean) to authenticated;
