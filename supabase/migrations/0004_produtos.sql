-- Etapa 5: catálogo de produtos + fotos
create table if not exists public.produtos (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) > 0),
  descricao text,
  foto_url text,
  categoria text not null default 'personalizado'
    check (categoria in ('corporativo', 'decorativo', 'personalizado', 'chaveiros', 'organizadores')),
  material text not null default 'PLA',
  filamento_id uuid references public.filamentos(id) on delete set null, -- rolo usado no custo (opcional)
  peso_medio_g numeric(10,1) not null default 0 check (peso_medio_g >= 0),
  tempo_medio_min integer not null default 0 check (tempo_medio_min >= 0),
  tempo_acabamento_min integer not null default 0 check (tempo_acabamento_min >= 0),
  preco_manual numeric(10,2) check (preco_manual >= 0), -- null = usa o preço estimado
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.produtos enable row level security;

create policy "usuario logado gerencia produtos" on public.produtos
  for all to authenticated using (true) with check (true);

-- Bucket público para as fotos (leitura pública; só o usuário logado envia/apaga)
insert into storage.buckets (id, name, public)
values ('produtos', 'produtos', true)
on conflict (id) do nothing;

create policy "logado envia fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'produtos');
create policy "logado altera fotos" on storage.objects
  for update to authenticated using (bucket_id = 'produtos');
create policy "logado apaga fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'produtos');
