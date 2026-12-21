# SixLabs3D · Guia técnico

## Tecnologia

- [Next.js 16](https://nextjs.org) (App Router, Server Actions) + React 19 + TypeScript
- Tailwind CSS v4, fonte Montserrat
- [Supabase](https://supabase.com): banco Postgres, login (um usuário, sem cadastro), RLS em todas as tabelas, Storage para fotos
- `@react-pdf/renderer` para o PDF, `@dnd-kit` para o Kanban
- Assistente: API compatível com OpenAI (Gemini por padrão)
- Deploy na Vercel

## Rodar no computador

Precisa de Node.js 22.13+ (linha 22) ou 24+.

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha:
   - `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: painel do Supabase → Project Settings → API.
   - `GEMINI_API_KEY`: para o assistente (opcional; sem ela o assistente avisa que falta a chave).
   - `GMAIL_USUARIO` e `GMAIL_SENHA_APP`: para enviar e-mails (opcional). A senha é uma "senha de app" do Google, não a da conta.
   - `BAMBU_TOKEN`, `BAMBU_UID`, `BAMBU_SERIAL`: para o card da impressora (opcional). Gere com `scripts/bambu-token.ps1`; o token vence em ~3 meses.
3. Rode:
   ```bash
   npm run dev
   ```
   e abra http://localhost:3000.

> Se as chaves apontarem para produção, alterações locais afetam dados reais. Os links de orçamento enviados por e-mail usam o domínio de produção definido em `src/lib/email.ts`.

## Banco de dados

As migrações ficam em `supabase/migrations/`, numeradas (`0001` a `0019`). Para um banco novo, rode todas em ordem no **SQL Editor** do painel do Supabase. Depois crie o usuário em Authentication → Users (não há tela de cadastro).

Regras importantes, já garantidas pelas funções do banco:

- Pedido e itens são salvos juntos pela função `salvar_pedido` (transação).
- Status muda só por `mudar_status_pedido`, que faz a baixa de filamento.
- Estoque de filamento muda só por `ajustar_filamento`, que registra o motivo em `movimentacoes_filamento`.

## Publicar

Todo push na branch `main` do GitHub publica sozinho na Vercel. As mesmas variáveis do `.env.local` precisam estar em Vercel → Settings → Environment Variables.

Antes de publicar:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## Estrutura

```
src/
  app/
    (app)/          telas com login: pedidos, kanban, fila, filamentos, clientes, relatorio, configuracoes
    login/          tela de entrada
  components/       peças compartilhadas (menu, assistente, card da impressora…)
  lib/              custos, leitura de dados, formatação, Supabase, fotos
  proxy.ts          proteção das rotas (no Next 16 o middleware se chama proxy)
supabase/migrations/   SQL do banco
scripts/               bambu-token.ps1
public/marca/          logos
```

Convenções de código e regras de negócio detalhadas: [`CLAUDE.md`](CLAUDE.md).
