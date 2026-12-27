-- Caixa da empresa: saldo inicial, lançamentos manuais e compras de filamento.
-- Os pagamentos dos pedidos não são copiados: a visão caixa_extrato junta os dois.
create table if not exists public.caixa (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('inicial', 'manual', 'filamento')),
  data date not null default (now() at time zone 'America/Fortaleza')::date,
  valor numeric(10,2) not null,                        -- + entrada / - saída
  descricao text not null check (length(trim(descricao)) between 1 and 200),
  do_bolso boolean not null default false,             -- pago pelo dono: só anotado, não mexe no saldo
  filamento_id uuid references public.filamentos(id) on delete set null,
  created_at timestamptz not null default now(),
  check (tipo = 'inicial' or valor <> 0)
);
create unique index if not exists caixa_inicial_unico on public.caixa (tipo) where tipo = 'inicial';
create index if not exists caixa_data_idx on public.caixa (data desc);

alter table public.caixa enable row level security;
drop policy if exists "usuario logado gerencia caixa" on public.caixa;
create policy "usuario logado gerencia caixa" on public.caixa
  for all to authenticated using (true) with check (true);

-- Só conta o que foi registrado depois do saldo inicial; pagamento com data anterior a ele já estava no saldo
create or replace view public.caixa_extrato with (security_invoker = on) as
  with ini as (select created_at from public.caixa where tipo = 'inicial')
  select c.id, c.tipo, c.data, c.valor, c.descricao, c.do_bolso, null::uuid as pedido_id, c.created_at
    from public.caixa c, ini
   where c.created_at >= ini.created_at
  union all
  select p.id, 'pagamento', p.pago_em, p.valor, 'Pedido #' || d.numero || coalesce(' · ' || cl.nome, ''), false, p.pedido_id, p.created_at
    from public.pagamentos p
    join public.pedidos d on d.id = p.pedido_id
    left join public.clientes cl on cl.id = d.cliente_id, ini
   where p.created_at >= ini.created_at
     and p.pago_em >= (ini.created_at at time zone 'America/Fortaleza')::date;
revoke all on public.caixa_extrato from anon;
grant select on public.caixa_extrato to authenticated;

-- null = saldo inicial ainda não informado
create or replace function public.saldo_caixa()
returns numeric language sql stable security invoker set search_path = public
as $$ select sum(valor) from caixa_extrato where not do_bolso $$;

-- Compra: entrada no estoque e saída de dinheiro numa operação só
create or replace function public.comprar_filamento(p_filamento uuid, p_gramas numeric, p_motivo text, p_valor numeric, p_do_bolso boolean)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not coalesce(p_gramas > 0 and p_valor > 0, false) then raise exception 'Gramas e valor precisam ser maiores que zero'; end if;
  perform ajustar_filamento(p_filamento, p_gramas, p_motivo);
  insert into caixa (tipo, valor, descricao, do_bolso, filamento_id)
  select 'filamento', -p_valor, left('Filamento ' || f.material || ' ' || f.cor || ' · ' || round(p_gramas) || ' g', 200), coalesce(p_do_bolso, false), f.id
    from filamentos f where f.id = p_filamento;
end $$;
