-- E-mails enviados pelo sistema, com o PDF como foi enviado e quando foi aberto.
create table if not exists public.emails (
  id uuid primary key default gen_random_uuid(),       -- vai no link do e-mail: só quem recebeu conhece
  cliente_id uuid references public.clientes(id) on delete cascade,
  pedido_id uuid references public.pedidos(id) on delete cascade,
  para text not null check (length(para) between 3 and 254),
  assunto text not null check (length(trim(assunto)) between 1 and 150),
  texto text not null check (length(trim(texto)) between 1 and 5000),
  pdf text,                                            -- base64; null = sem orçamento
  enviado_em timestamptz not null default now(),
  aberto_em timestamptz,                               -- imagem do e-mail carregada
  visto_em timestamptz                                 -- clicou em "Ver orçamento"
);
create index if not exists emails_cliente_idx on public.emails (cliente_id, enviado_em desc);
create index if not exists emails_pedido_idx on public.emails (pedido_id, enviado_em desc);

alter table public.emails enable row level security;
drop policy if exists "usuario logado gerencia emails" on public.emails;
create policy "usuario logado gerencia emails" on public.emails
  for all to authenticated using (true) with check (true);

-- quem recebe não tem login: estas duas funções são o único acesso de fora, e só pelo id do e-mail
create or replace function public.email_aberto(p_id uuid)
returns void language sql security definer set search_path = ''
as $$
  update public.emails set aberto_em = now() where id = p_id and aberto_em is null;
$$;

create or replace function public.email_orcamento(p_id uuid, p_registrar boolean)
returns text language plpgsql security definer set search_path = ''
as $$
begin
  if p_registrar then
    update public.emails set visto_em = coalesce(visto_em, now()), aberto_em = coalesce(aberto_em, now()) where id = p_id;
  end if;
  return (select pdf from public.emails where id = p_id);
end $$;

revoke execute on function public.email_aberto(uuid), public.email_orcamento(uuid, boolean) from public;
grant execute on function public.email_aberto(uuid), public.email_orcamento(uuid, boolean) to anon, authenticated;
