@AGENTS.md

# SixLabs3D — Sistema de gestão

Sistema interno da SixLabs3D (impressão 3D, São Luís-MA). Usuário único (o dono), uso intenso pelo celular.

## Stack
Next.js (App Router, versão 16 — ler `node_modules/next/dist/docs/` antes de usar APIs) + TypeScript + Tailwind v4 + Supabase (banco, login de um usuário só, sem cadastro, RLS em tudo) + deploy na Vercel.

## Identidade
- Roxo `#7137C8` (`bg-roxo`, `text-roxo`), cinza `#434343` (`text-cinza`), branco. Fonte Montserrat.
- Logos em `public/marca/`: `icone.webp`, `logo-horizontal.png`, `logo-texto.webp`.
- Interface toda em português (pt-BR), mobile-first, valores em R$.

## Dados da empresa (orçamento PDF)
CNPJ 65.665.472/0001-09 · WhatsApp (98) 98771-0974 · sixlab3d@gmail.com · pagamento via PIX · prazo padrão 7 dias · validade do orçamento configurável.

## Regras de negócio
- Preço: sempre mostrar **preço estimado** (custo × (1 + margem)) e permitir **preço manual** que sobrescreve. Lucro real usa o preço efetivo (manual ?? estimado).
- Custo por peça: filamento (g/1000 × preço/kg) + energia (h × W/1000 × tarifa) + desgaste (h × R$/h) + acabamento (h × R$/h), tudo × (1 + margem de falha). Funções puras em `src/lib/custos.ts`. Parâmetros na tabela `configuracoes` (linha única).
- Não há catálogo: cada peça é única e nasce no pedido. O item guarda peso/tempo/preço/custo do momento (pedidos antigos não mudam). A tabela `produtos` ficou no banco só como histórico; o bucket `produtos` guarda as fotos dos itens.
- Pagamentos: tabela `pagamentos` (gravam na hora, fora do `salvar_pedido`). Do "Aprovado" em diante o que falta é "a receber", inclusive já entregue; contas em `pedidos/pagamentos.ts`.
- Peças por bandeja (`pecas_por_bandeja`, padrão 1): peso, cores, purga e tempo de impressão do item são da bandeja inteira; por peça = ÷ peças por bandeja; tempo de impressora = bandejas (arredondado para cima) × tempo. Contas em `pedidos/tipos.ts` (`bandejas`, `minutosImpressao`, `gramasItem`); a baixa no banco divide igual (migração 0014).
- Funil (`/clientes`, contas em `clientes/funil.ts`): Contato (cliente sem pedido, até 30 dias) → Orçamento enviado → Negociando (`negociando`) → Fechados no mês (`aprovado_em`). Perdido é marca no orçamento (`perdido_em` + `motivo_perda`), não status: toda lista de orçamentos/abertos precisa excluir `perdido_em`. "Parado" = 3+ dias desde `contato_em` (ou criação). O gatilho `pedidos_funil` (0015) cuida desses campos quando o status muda. A lista de clientes fica em `/clientes/lista`.
- Ficha do cliente (`/clientes/[id]`, contas em `[id]/ficha.ts`; o cadastro é editado em `[id]/editar`): total comprado = pedidos do "Aprovado" em diante; o histórico é montado na leitura a partir das datas de pedidos, pagamentos e notas (tabela `notas_cliente`, 0016). `/pedidos/novo?cliente=<id>` abre o pedido com o cliente escolhido.
- Lembretes (`/clientes/lembretes`, contas em `lembretes/lembretes.ts`, leitura única em `lembretes/dados.ts`): os automáticos são calculados na leitura; a tabela `lembretes` (0017) guarda os criados pelo dono e, pela `chave` da ocorrência, o que foi adiado ou feito. Regras ligadas em `configuracoes.lembrete_*`. `#31` no título liga o lembrete ao pedido do mesmo cliente. Feito/mensagem num orçamento = contato (`contato_em`). Textos do WhatsApp só em `clientes/mensagens.ts`.
- E-mail (`clientes/EnviarEmail.tsx`, `clientes/email-actions.ts`, envio em `lib/email.ts` pelo Gmail com senha de app): sempre revisado pelo dono antes de sair. Empresa (PJ) com e-mail trata por e-mail: ele é o botão principal no lugar do WhatsApp (`prefereEmail` em `clientes/emails.ts`). A tabela `emails` (0019) guarda o envio e o PDF como foi enviado. `/email/<id>` (ver orçamento) e `/email/<id>/aberto.png` são as únicas rotas públicas: só acessam o banco pelas funções `email_orcamento` e `email_aberto`.
- Fila de impressão (`/fila`): pedidos aprovados e produzindo; ordem e previsão em `fila/previsao.ts`, com `configuracoes.horas_impressao_dia`.
- Impressão ao vivo (0021): a fila lê a Bambu a cada 30 s (`components/useImpressora.ts`, mesmo gancho do card do Início) e refaz a previsão no navegador com o tempo que falta. `pedidoDaImpressao` (`fila/previsao.ts`) descobre o pedido: escolha do dono (tabela `impressoes`, uma linha por trabalho da impressora), `#15` no nome do arquivo ou o único produzindo. Bandeja só conta (`pedidos.bandejas_feitas`) quando o dono confere, pela RPC `conferir_impressao`; o pedido nunca muda de etapa sozinho.
- Foto e link do modelo (`foto_url`, `link_modelo`) são internos do item: não vão para o PDF. Link sempre passa por `linkSeguro`.
- Estoque de filamento só muda via RPC `ajustar_filamento(p_filamento, p_gramas, p_motivo, p_pedido)`, que grava em `movimentacoes_filamento`. Nunca dar update direto em `gramas_restantes`.
- Caixa (`/caixa`, 0020): começa no saldo inicial informado; só conta o que foi registrado depois dele. Tabela `caixa` = saldo inicial, lançamentos manuais e compras de filamento (RPC `comprar_filamento`, estoque + dinheiro juntos); os pagamentos dos pedidos **não** são copiados, a visão `caixa_extrato` junta tudo. Saldo sempre pela função `saldo_caixa()`. `do_bolso` = pago pelo dono, não mexe no saldo. Excluir a compra no Caixa não mexe no estoque.
- Baixa de filamento automática quando o pedido entra em "Pronto", uma vez só (flag `baixa_estoque_feita`).
- Kanban: Orçamento → Aprovado → Produzindo → Acabamento → Pronto → Entregue. Destacar atrasados.

## Etapas (o dono testa cada uma antes da próxima)
0 Setup ✓ · 1 Supabase + login + layout ✓ · 2 Configurações ✓ · 3 Clientes ✓ · 4 Filamentos ✓ · 5 Catálogo + custos ✓ · 6 Pedidos ✓ · 7 Kanban + baixa ✓ · 8 PDF ✓ · 9 Dashboard ✓ · 10 Deploy ✓

## Convenções técnicas
- Auth via `src/proxy.ts` (Next 16 renomeou middleware → proxy). Rotas privadas em `src/app/(app)/`.
- Dados dinâmicos (`cookies()`, Supabase) em Server Components precisam de `<Suspense>`, senão o build falha (prerender parcial). `createClient()` já chama `await io()` porque o Supabase lê `Date.now()`.
- Dados compartilhados entre server e client (ex.: `src/lib/menu.ts`) não podem ficar em arquivo `"use client"`.
- Formulários: Server Action + `useActionState` (ver `configuracoes/`). Campos numéricos do Postgres podem chegar como string: converter.
- Hooks de URL (`usePathname`, etc.) em Client Components também precisam de `<Suspense>` (ver `components/Menu.tsx`).
- Páginas dinâmicas: tipar `params: Promise<{ id: string }>` direto (o `PageProps<...>` depende de tipos gerados).
- CRUD padrão: lista (client, filtro local) + `novo/` + `[id]/` com o mesmo Form; telefone/CNPJ guardados só com dígitos (`lib/format.ts`).
- Custo: usar sempre `calcularCusto`/`precoKgPara`/`precoKgItem` de `lib/custos.ts` (preço/kg = rolo escolhido ou média dos rolos ativos do material). Preço estimado arredonda para cima em R$ 0,50. Leitura de config/filamentos em `lib/dados.ts`.
- Fotos: upload direto do navegador para o bucket público `produtos` (reduz para 1200px WebP antes), via `enviarFoto` (`lib/foto.ts`).
- Pedidos: salvar sempre via RPC `salvar_pedido(p_pedido jsonb, p_itens jsonb)` (transação; reescreve os itens). Totais/atraso/datas em `pedidos/tipos.ts` (`totaisPedido`, `estaAtrasado`, `hojeISO` no fuso America/Fortaleza).
- Status de pedido muda só via RPC `mudar_status_pedido(p_pedido, p_status)` (Kanban e formulário); ela chama `baixar_filamento_pedido`, que desconta uma vez (flag). Editar itens depois da baixa não desconta de novo.
- PDF do orçamento: route handler `pedidos/[id]/orcamento/route.ts` + `@react-pdf/renderer` (`Documento.tsx`, fonte Montserrat em `assets/fontes/`, logo PNG, inclui observações do pedido; QR do PIX fixo em `assets/pix-qr.png`, chave CNPJ, sem valor).
- Dashboard (tela inicial `(app)/page.tsx`): operacional (em andamento, a receber, fila, orçamentos, alertas, entregas) + saldo do caixa + total faturado e nº de entregues no mês. Lucro, custo e margem só no Relatório. Faturamento = pedidos entregues no mês (`entregue_em`, fuso Fortaleza).
- Transições: troca de tela só com CSS (`surgir` no `globals.css`: o `Cabecalho` entra na hora e o resto da tela surge; não usar `<ViewTransition>`, travava no celular); troca de tema em círculo (`SeletorTema`, classe `trocando-tema`); Animação do Kanban em `kanban/animacao.ts`.
- Apagar em cards: `components/Apagar.tsx` (lixeira + janela de confirmação); a ação devolve `{ erro? }`. Cliente com pedido não pode ser apagado (o banco recusa).
- Migrações SQL em `supabase/migrations/`, rodadas no SQL Editor do painel.
- No Windows PowerShell 5.1, não reescrever arquivos com `Get-Content`/`Set-Content` (estraga UTF-8).

## Ambiente
Windows. Node instalado em `C:\Program Files\nodejs`.
Produção: https://sixlabs3d-sistema.vercel.app (Vercel, time SYBAU) — deploy automático a cada push na `main` do GitHub `sxlvadev/sixlabs3d-sistema` (privado).
Supabase: projeto `sixlabs3d` (região sa-east-1). Chaves em `.env.local` (modelo em `.env.example`).
Impressora: Bambu Lab X2D (consumo estimado 200 W). Tarifa Equatorial MA B1: R$ 0,8888/kWh.
