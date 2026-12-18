-- Funil de clientes: orçamento em negociação, último contato, perdido (com motivo) e data em que fechou.
-- Perdido é uma marca no orçamento, não um status: assim não entra em faturamento, fila nem estoque.
alter table public.pedidos
  add column if not exists negociando boolean not null default false,
  add column if not exists contato_em timestamptz,   -- último contato/mudança de etapa; null = desde a criação
  add column if not exists perdido_em timestamptz,
  add column if not exists motivo_perda text check (motivo_perda in ('preco', 'prazo', 'sumiu', 'outro')),
  add column if not exists aprovado_em timestamptz;

-- pedidos que já passaram de orçamento: a criação é a melhor data que existe
update public.pedidos set aprovado_em = created_at where status <> 'orcamento' and aprovado_em is null;

-- status muda por salvar_pedido e mudar_status_pedido: o gatilho cobre os dois
create or replace function public.pedidos_funil()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status <> 'orcamento' then
    new.aprovado_em := coalesce(new.aprovado_em, now());
    new.negociando := false;
    new.perdido_em := null;
    new.motivo_perda := null;
  else
    new.aprovado_em := null;
    if tg_op = 'UPDATE' and old.status <> 'orcamento' then new.contato_em := now(); end if;
  end if;
  return new;
end $$;

drop trigger if exists pedidos_funil on public.pedidos;
create trigger pedidos_funil before insert or update of status on public.pedidos
  for each row execute function public.pedidos_funil();
