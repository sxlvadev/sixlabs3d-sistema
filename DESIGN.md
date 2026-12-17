# DESIGN.md — SixLabs3D · Sistema de gestão

## Contexto
- Tipo: ferramenta interna / dashboard operacional, um usuário (o dono), uso intenso no celular.
- Ação principal: mover pedidos pela produção e saber o que está atrasado.
- Adjetivos: direto, técnico, confiável, denso. Essência: **oficina técnica**.

## Direção
Painel de máquina, não site de marketing: blocos sem borda separados por espaço,
números grandes e alinhados, cor só onde há significado.

- **Assinatura:** blocos `bg-superficie` sobre o fundo cinza-lilás, sem borda nem sombra; quadros de números (`rounded-lg`, `gap-2`) com rótulo em caixa-alta pequena.
- **Monocromático:** status e alertas usam só tons de roxo e cinza (quanto mais perto de entregar, mais forte). Sem verde, âmbar ou vermelho.
- Marca é fixa: roxo `#7137C8` e Montserrat (exceção consciente à regra "evitar violeta": é a cor da empresa).

## Tokens (`src/app/globals.css`)
| Token | Valor | Papel |
|---|---|---|
| `roxo` | #7137c8 | ação principal, item ativo, valor em destaque (10%) |
| `roxo-escuro` | #5a2ba3 | hover da ação principal |
| `roxo-claro` | #f1ebfa | item ativo, botões secundários, avisos, linha atrasada |
| `cinza` | #434343 | texto |
| `cinza-claro` | #f0eff2 (escuro #121214) | fundo do app |
| `linha` | igual ao fundo | bordas antigas somem: separação é pelo espaço |
| superfície | branco (escuro #1b1b1f) | blocos de conteúdo |
| zinc-50 / zinc-100 | #f7f6f9 / #eae8ee | fundo de item dentro de bloco / campos e trilhos de barra |
| estados | red-*/green-*/amber-*/blue-* do Tailwind **remapeados para roxos e cinzas** em `globals.css` | atrasado, sucesso, atenção (classes antigas continuam valendo) |

- Fonte: Montserrat (corpo e títulos), `tabular-nums` global.
- Raios: `rounded-md` (6px) em botões, `rounded-lg` (8px) em campos e quadros de número, `rounded-xl` (12px) em blocos de seção; pílulas de status e chips `rounded-full`.
- Sombra: nenhuma em repouso. Só a barra fixa de salvar e o card sendo arrastado têm sombra.
- Campos: sem borda, `bg-zinc-100`, `min-h-11`, rótulo em caixa-alta 11px bold.
- Ícones: `lucide-react` via `components/Icone.tsx`, traço 2 (casa com o texto médio/semibold). Sem emoji na interface.
- Foco: contorno roxo 2px global (`:focus-visible`). `prefers-reduced-motion` zera transições.

## Regras de componentes
- Topo das telas: `components/Cabecalho.tsx` (`Cabecalho` com título 26/30px extrabold + resumo; `BotaoNovo`; `TituloBloco` para títulos de bloco).
- Atrasado = fundo `roxo-claro` na linha/card e texto roxo forte (não usar faixa lateral grossa).
- Exclusões confirmam dentro da página (`components/ExcluirComConfirmacao.tsx`), nunca `confirm()`.
- Valores monetários alinhados à direita.

## Visual novo (2026-12-17)
Segue o design "SixLabs3D · Gestão" (artifact bf4ca896…): Painel, Kanban, Pedidos, Pedido, Filamentos, Fila, Relatório, Clientes e Configurações.
- Filamentos: carretel com a cor do rolo (`cor_hex`), risco do mínimo na barra, "Gasto no mês" pelas saídas de `movimentacoes_filamento`.
- Fila: linha do tempo em horas de impressora por dia (`preverFila` devolve `inicio`/`fim`/`falta`), risco = data de entrega.
- Configurações: "Exemplo ao vivo" recalcula uma peça de 100 g com o que está digitado, antes de salvar.
- A auditoria de 2026-12-08 abaixo vale como histórico: `rounded-xl` e chips `rounded-full` voltaram de propósito no visual novo.

## Auditoria (2026-12-08)
Removido: emojis como ícones, sombras difusas em ~30 blocos, `rounded-xl`, faixas laterais `border-l-4`, cartão roxo cheio no Painel, chips `rounded-full`. Pendente: revisar telas de formulário (estados de erro inline) com a mesma régua.

## Polimento (make-interfaces-feel-better, 2026-12-08)
- Títulos com `text-wrap: balance`, parágrafos com `pretty`; `antialiased` na raiz.
- Botões encolhem para `scale(0.96)` ao pressionar (150ms ease-out, só scale/cor/opacidade); cards arrastáveis ficam de fora.
- Alvos de toque: botões do Kanban ≥ 36×40px, do chat 40×40px.
- Rejeitado de propósito: trocar bordas por sombras em cartões (a direção "oficina técnica" usa linha de 1px para estrutura; a skill aceita borda em UI densa).

## Modo escuro (2026-12-08)
- Tema escolhido em Claro / Escuro / Sistema (`components/SeletorTema.tsx`, menu lateral e tela "Mais"), salvo no `localStorage`; o script `SCRIPT_TEMA` aplica a classe `.dark` no `<html>` antes da hidratação.
- Cores da marca são variáveis (`--roxo`, `--tinta`, `--fundo`, `--linha`, `--superficie`) trocadas em `:root.dark`. Use `bg-superficie` (nunca `bg-white`) para blocos.
- No escuro, a paleta zinc/red/green/amber/blue do Tailwind é redefinida: fundos de alerta escurecidos, textos de alerta clareados. Roxo fica um pouco mais claro (#8b5ce0) para manter contraste.
- Logo: `components/Logo.tsx` troca para `logo-horizontal-escuro.png` ("Labs3D" claro). O PDF do orçamento continua sempre claro.

## Tela de login (2026-12-17)
- Sem cartão: logo vertical (SVG em `public/marca/logo-vertical*.svg`), e-mail e senha só com placeholder, "Manter conectado" e Entrar, sobre `roxo-claro` (claro) / `cinza-claro` (escuro).
- Fundo com textura topográfica (`public/marca/textura*.svg`, 96px) só nas bordas: máscara radial deixa o centro limpo.
- Senha errada: mensagem com `role="alert"`, o e-mail continua preenchido e o foco volta para a senha.
