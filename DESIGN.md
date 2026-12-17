# DESIGN.md — SixLabs3D · Sistema de gestão

## Contexto
- Tipo: ferramenta interna / dashboard operacional, um usuário (o dono), uso intenso no celular.
- Ação principal: mover pedidos pela produção e saber o que está atrasado.
- Adjetivos: direto, técnico, confiável, denso. Essência: **oficina técnica**.

## Direção
Painel de máquina, não site de marketing: linhas finas em vez de cartões com sombra,
números grandes e alinhados, cor só onde há significado.

- **Assinatura:** a faixa de números do Painel, uma grade dividida por linhas de 1px (sem cartões soltos), com rótulos em caixa-alta pequena.
- Marca é fixa: roxo `#7137C8` e Montserrat (exceção consciente à regra "evitar violeta": é a cor da empresa).

## Tokens (`src/app/globals.css`)
| Token | Valor | Papel |
|---|---|---|
| `roxo` | #7137c8 | ação principal, item ativo, valor em destaque (10%) |
| `roxo-escuro` | #5a2ba3 | hover da ação principal |
| `roxo-claro` | #f1ebfa | fundo do item de menu ativo, coluna em hover |
| `cinza` | #434343 | texto |
| `cinza-claro` | #f5f5f4 | fundo do app (60%) |
| `linha` | #e2e2e0 | bordas de 1px, divisórias |
| superfície | branco | blocos de conteúdo (30%) |
| estados | red-*/green-*/amber-* do Tailwind | atrasado/erro, sucesso, atenção |

- Fonte: Montserrat (corpo e títulos), `tabular-nums` global.
- Raios: `rounded-md` (6px) em controles e cards do Kanban, `rounded-lg` (8px) em blocos. Nada acima disso, exceto pílulas de status.
- Sombra: nenhuma em repouso. Elevação só no card sendo arrastado (`shadow-lg`). Nunca borda + sombra juntas.
- Ícones: `lucide-react` via `components/Icone.tsx`, traço 2 (casa com o texto médio/semibold). Sem emoji na interface.
- Foco: contorno roxo 2px global (`:focus-visible`). `prefers-reduced-motion` zera transições.

## Regras de componentes
- Atrasado = borda vermelha clara + data em vermelho com "· atrasado" (não usar faixa lateral grossa).
- Exclusões confirmam dentro da página (`components/ExcluirComConfirmacao.tsx`), nunca `confirm()`.
- Valores monetários alinhados à direita.

## Auditoria (2026-12-08)
Removido: emojis como ícones, sombras difusas em ~30 blocos, `rounded-xl`, faixas laterais `border-l-4`, cartão roxo cheio no Painel, chips `rounded-full`. Formulários revisados em 2026-12-17 (ver abaixo).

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
- Celular: logo, título "Entrar" e formulário num bloco com linha de 1px sobre `cinza-claro`. Desktop (`lg`): painel roxo da marca à esquerda (grade fina de 24px + ícone em marca d'água) e formulário solto à direita.
- Rótulos em caixa-alta pequena, campos com ícone, botão de mostrar/ocultar senha, aviso de Caps Lock, erro com `role="alert"` que mantém o e-mail preenchido e devolve o foco para a senha.

## Formulários (2026-12-17)
- Peças em `components/Campo.tsx`: `Campo` (rótulo em caixa-alta pequena + erro ou ajuda embaixo), `classeCampo`, `AvisoErro`, `AvisoSalvo`, `BotaoSalvar` (com carregando), `BotoesForm`, `useFocoNoErro`.
- Actions devolvem `EstadoForm` (`lib/formulario.ts`): `campos` marca cada campo errado (borda vermelha + texto embaixo, `aria-invalid`), `valores` devolve o que foi digitado, porque o React limpa o formulário depois da action. Use `comErro(form, campos)`.
- Campos com `text-base` (16px) para o iPhone não dar zoom. `noValidate`: quem valida é o servidor, com mensagem em português.
- Telas carregando: esqueleto cinza (`components/Carregando.tsx`, e um próprio no Painel), nunca "Carregando..." em texto. Erro inesperado: `(app)/error.tsx` com "Tentar de novo".
