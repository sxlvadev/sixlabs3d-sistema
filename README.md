# SixLabs3D · Gestão

Sistema interno da **SixLabs3D** (impressão 3D, São Luís-MA): pedidos, custos, estoque de filamento, produção e recebimentos num lugar só. Feito para um usuário (o dono), usado principalmente pelo celular.

**Produção:** https://sixlabs3d-sistema.vercel.app

## O que o sistema faz

| Tela | Para quê |
|---|---|
| **Início** | Faturamento do mês, pedidos em andamento, valor a receber, fila de impressão, orçamentos abertos, status da impressora, pedidos atrasados, entregas dos próximos 7 dias e filamento acabando. |
| **Pedidos** | Cria e edita pedidos com itens únicos (cada peça nasce no pedido). Calcula custo e **preço automático** (custo + margem, arredondado para cima em R$ 0,50); o preço pode ser digitado à mão quando o automático não servir. Itens com cores, variações, foto e link do modelo. Cliente com sugestões do cadastro; nome novo é cadastrado ao salvar. |
| **Assistente** | Botão flutuante: você descreve o pedido em texto livre ("3 chaveiros pra Ana, 16 g e 1h20 cada, entrega sexta…") e a IA preenche o formulário. |
| **Orçamento PDF** | Gera o orçamento com logo, dados da empresa, itens, cores, validade e observações. |
| **Pagamentos** | Registra sinal/pagamentos por pedido (PIX, dinheiro, cartão). Do "Aprovado" em diante, o que falta aparece como "a receber". |
| **Kanban** | Orçamento → Aprovado → Produzindo → Acabamento → Pronto → Entregue, arrastando os cartões. Destaca atrasados. Ao chegar em "Pronto", o filamento é baixado do estoque (uma vez só). |
| **Fila de impressão** | Pedidos aprovados e em produção em ordem, com previsão de término pelas horas de impressão por dia. |
| **Filamento** | Rolos com material, cor, preço/kg e gramas restantes; ajustes de estoque ficam registrados. |
| **Caixa** | Saldo da empresa: pagamentos dos pedidos entram, compras de filamento e gastos saem. O que foi pago do bolso do dono fica só anotado. |
| **Relatório** | Resumo do mês (pedidos entregues): faturamento, lucro, filamento e horas gastos, por canal de origem. |
| **Clientes** | Funil de orçamentos (contato, enviado, negociando, fechado), aviso de orçamento parado, mensagem pronta no WhatsApp e perdidos com motivo; ficha com total comprado, a receber, histórico e notas; lembretes automáticos e seus, com mensagem pronta; cadastro com WhatsApp, PF/PJ e CNPJ. |
| **Configurações** | Tarifa de energia, consumo da impressora, desgaste, hora de acabamento, margens, validade do orçamento, horas de impressão por dia. |

Tema claro/escuro, interface toda em português e valores em R$.

## Como o custo é calculado

Por peça: **filamento** (g ÷ 1000 × preço/kg) + **energia** (h × W ÷ 1000 × tarifa) + **desgaste** (h × R$/h) + **acabamento** (h × R$/h), tudo × (1 + margem de falha).
Preço sugerido = custo × (1 + margem de lucro). As funções ficam em `src/lib/custos.ts` e os parâmetros na tabela `configuracoes`.

Cada item guarda peso, tempo, custo e preço do momento em que foi salvo: mudar uma configuração não altera pedidos antigos.

## Tecnologia

- [Next.js 16](https://nextjs.org) (App Router, Server Actions) + React 19 + TypeScript
- Tailwind CSS v4, fonte Montserrat
- [Supabase](https://supabase.com): banco Postgres, login (um usuário, sem cadastro), RLS em todas as tabelas, Storage para fotos
- `@react-pdf/renderer` para o PDF, `@dnd-kit` para o Kanban
- Assistente: API compatível com OpenAI (Gemini por padrão)
- Deploy na Vercel

## Rodar no computador

Precisa de Node.js 20+.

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

> O ambiente local usa o **mesmo banco** da produção. O que for salvo localmente vale de verdade.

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
