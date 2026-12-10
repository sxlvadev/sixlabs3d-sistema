-- Acesso só do dono. Antes, qualquer usuário logado no Supabase via tudo; se o cadastro
-- ("Allow new users to sign up") estiver ligado no painel, qualquer pessoa podia criar
-- uma conta pela API com a chave pública e ler/apagar clientes e pedidos.
--
-- O dono fica na tabela "dono". Esta migração cadastra como dono o usuário mais antigo.
-- CONFIRA depois de rodar:  select d.user_id, u.email from dono d join auth.users u on u.id = d.user_id;
-- Se não for você: update dono set user_id = (select id from auth.users where email = 'seu@email');
-- E desligue o cadastro em Authentication > Sign In / Providers > "Allow new users to sign up".

create table if not exists public.dono (
  id boolean primary key default true check (id), -- uma linha só
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table public.dono enable row level security; -- sem políticas: só o painel/SQL mexe

insert into public.dono (user_id)
select id from auth.users order by created_at limit 1
on conflict (id) do nothing;

create or replace function public.eh_dono()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from dono where user_id = auth.uid());
$$;
revoke all on function public.eh_dono() from public, anon;
grant execute on function public.eh_dono() to authenticated;

-- configurações
drop policy if exists "usuario logado le" on public.configuracoes;
drop policy if exists "usuario logado altera" on public.configuracoes;
drop policy if exists "dono le" on public.configuracoes;
drop policy if exists "dono altera" on public.configuracoes;
create policy "dono le" on public.configuracoes
  for select to authenticated using (public.eh_dono());
create policy "dono altera" on public.configuracoes
  for update to authenticated using (public.eh_dono()) with check (public.eh_dono());

-- tabelas com acesso total do dono
drop policy if exists "usuario logado gerencia clientes" on public.clientes;
drop policy if exists "dono gerencia" on public.clientes;
create policy "dono gerencia" on public.clientes
  for all to authenticated using (public.eh_dono()) with check (public.eh_dono());

drop policy if exists "usuario logado gerencia filamentos" on public.filamentos;
drop policy if exists "dono gerencia" on public.filamentos;
create policy "dono gerencia" on public.filamentos
  for all to authenticated using (public.eh_dono()) with check (public.eh_dono());

drop policy if exists "usuario logado gerencia movimentacoes" on public.movimentacoes_filamento;
drop policy if exists "dono gerencia" on public.movimentacoes_filamento;
create policy "dono gerencia" on public.movimentacoes_filamento
  for all to authenticated using (public.eh_dono()) with check (public.eh_dono());

drop policy if exists "usuario logado gerencia produtos" on public.produtos;
drop policy if exists "dono gerencia" on public.produtos;
create policy "dono gerencia" on public.produtos
  for all to authenticated using (public.eh_dono()) with check (public.eh_dono());

drop policy if exists "usuario logado gerencia pedidos" on public.pedidos;
drop policy if exists "dono gerencia" on public.pedidos;
create policy "dono gerencia" on public.pedidos
  for all to authenticated using (public.eh_dono()) with check (public.eh_dono());

drop policy if exists "usuario logado gerencia itens" on public.pedido_itens;
drop policy if exists "dono gerencia" on public.pedido_itens;
create policy "dono gerencia" on public.pedido_itens
  for all to authenticated using (public.eh_dono()) with check (public.eh_dono());

-- fotos (a leitura continua pública: o bucket é público)
drop policy if exists "logado envia fotos" on storage.objects;
drop policy if exists "logado altera fotos" on storage.objects;
drop policy if exists "logado apaga fotos" on storage.objects;
drop policy if exists "dono envia fotos" on storage.objects;
drop policy if exists "dono altera fotos" on storage.objects;
drop policy if exists "dono apaga fotos" on storage.objects;
create policy "dono envia fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'produtos' and public.eh_dono());
create policy "dono altera fotos" on storage.objects
  for update to authenticated using (bucket_id = 'produtos' and public.eh_dono());
create policy "dono apaga fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'produtos' and public.eh_dono());

-- Salvar pedido + aplicar o status (baixa de filamento, data de entrega) numa transação só.
-- Antes eram duas chamadas: se a segunda falhasse, o pedido ficava "pronto" sem baixa.
create or replace function public.salvar_pedido_completo(p_pedido jsonb, p_itens jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare v_id uuid;
begin
  v_id := salvar_pedido(p_pedido, p_itens);
  perform mudar_status_pedido(v_id, coalesce(p_pedido->>'status', 'orcamento'));
  return v_id;
end $$;
