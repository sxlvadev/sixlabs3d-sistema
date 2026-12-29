<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/marca/logo-horizontal-escuro.png">
  <img src="public/marca/logo-horizontal.png" alt="SixLabs3D" width="260">
</picture>

# Gestão de impressão 3D

A SixLabs3D usa este sistema para acompanhar cada encomenda desde o primeiro contato até a entrega e o pós-venda. Pelo celular, é possível calcular o preço de uma peça, enviar o orçamento, organizar a fila da impressora e conferir quanto falta receber.

[Abrir o sistema](https://sixlabs3d-sistema.vercel.app) · Acesso interno · Tema claro e escuro

![Tela de entrada da SixLabs3D](docs/telas/entrada.jpg)

*Os nomes de clientes e os valores financeiros foram ocultados nas capturas.*

## Início

![Painel de pedidos, alertas e entregas](docs/telas/painel.jpg)

O painel reúne os pedidos atrasados, as entregas dos próximos sete dias e os rolos de filamento que estão acabando. Também mostra a fila de impressão, o estado da impressora, os orçamentos em aberto, os pedidos em andamento, o faturamento do mês e o saldo a receber.

## Pedidos e preços

![Pedidos em aberto com filtros por etapa](docs/telas/pedidos.jpg)

Cada peça é criada no próprio pedido, com quantidade, cores, variações, foto e link do modelo 3D. Ao digitar o nome do cliente, o sistema sugere cadastros existentes. Se o cliente for novo, o cadastro é criado ao salvar.

![Formulário de novo pedido](docs/telas/pedido.jpg)

O **assistente de IA** preenche o formulário a partir de uma descrição em linguagem natural. Por exemplo:

> 3 chaveiros para a Ana, 16 g e 1h20 de impressão cada, entrega na sexta.

<details>
<summary>Ver o assistente de pedidos</summary>

![Assistente de pedidos aberto](docs/telas/assistente.jpg)

</details>

| Recurso | Como funciona |
| --- | --- |
| Custo por peça | Soma filamento, energia, desgaste da impressora e acabamento. Depois aplica a margem de falha. |
| Impressão multicolorida | Considera o peso de cada cor e distribui a purga proporcionalmente entre elas. |
| Peças por bandeja | Divide o peso e o tempo da bandeja entre as peças para calcular o custo unitário. Para planejar a fila, conta bandejas inteiras. |
| Preço sugerido | Aplica a margem de lucro sobre o custo e arredonda para cima em múltiplos de R$ 0,50. O preço também pode ser definido manualmente. |

**Exemplo de produção** — Se cabem 4 peças por bandeja e cada impressão leva 2 horas, um pedido de 10 peças ocupa 3 bandejas e reserva 6 horas de impressora na previsão da fila.

## Orçamentos e envio

- O PDF inclui a marca, os dados da empresa, as peças, as cores, os valores, a validade, as observações e um QR Code para pagamento via PIX.
- Antes de enviar por e-mail, o responsável revisa a mensagem. O cliente recebe um link para consultar o orçamento sem entrar no sistema.
- O histórico preserva a versão enviada do PDF e distingue o aviso de abertura do e-mail da visualização do orçamento.

## Clientes e acompanhamento comercial

![Funil de vendas e lembretes de contato](docs/telas/clientes.jpg)

O funil organiza os clientes por **Contato → Orçamento enviado → Negociando → Fechados no mês**. Orçamentos sem contato há três dias ou mais ganham destaque. Se a negociação não avançar, é possível registrar o motivo da perda.

A ficha reúne dados de pessoa física ou jurídica, WhatsApp, e-mail, CNPJ, notas, pedidos, pagamentos, total comprado e saldo pendente. Para empresas com e-mail cadastrado, o envio por e-mail aparece como opção principal.

Os **lembretes automáticos** ajudam a retomar orçamentos, avisar que uma peça está pronta, fazer o pós-venda e procurar clientes inativos. Também é possível criar um lembrete próprio, vinculá-lo a um pedido, adiar ou concluir o contato e usar mensagens prontas no WhatsApp.

## Produção e estoque

![Kanban de produção](docs/telas/kanban.jpg)

**Orçamento → Aprovado → Produzindo → Acabamento → Pronto → Entregue**

- **Kanban** — Arraste os cartões entre as etapas e identifique os pedidos atrasados.
- **Fila de impressão** — Consulte a ordem dos pedidos aprovados e em produção. A previsão de término considera as horas de impressão disponíveis por dia e o tempo que falta na impressora, lido ao vivo. Ao terminar cada bandeja, você confirma se deu certo.
- **Bambu Lab** — Acompanhe o progresso da impressão, o tempo restante, a camada atual e as temperaturas do bico e da mesa.
- **Filamentos** — Consulte material, cor, preço por quilo e gramas restantes de cada rolo. Os ajustes ficam registrados no histórico de movimentações.

![Fila de impressão e previsão de término](docs/telas/fila.jpg)

![Estoque por material e cor](docs/telas/filamentos.jpg)

O estoque é descontado uma única vez quando o pedido chega a **Pronto**, inclusive se ele passar direto para **Entregue**. Editar os itens após a baixa não gera um novo desconto.

<details>
<summary>Ver o cadastro de filamento</summary>

![Cadastro de um novo rolo](docs/telas/filamento.jpg)

</details>

## Pagamentos e resultados

![Relatório mensal e evolução dos últimos seis meses](docs/telas/relatorio.jpg)

O sistema registra sinais e pagamentos parciais por PIX, dinheiro ou cartão. A partir da aprovação, o saldo pendente entra no **total a receber**.

O **Caixa** mostra o saldo da empresa a partir do valor inicial informado. Os pagamentos dos pedidos entram e as compras de filamento saem automaticamente; os demais gastos são lançados à mão. O filamento pago do bolso do dono fica apenas anotado.

O **faturamento mensal** considera a data de entrega. Por exemplo, se um pedido de R$ 150 for aprovado em março com R$ 50 de sinal, ficam R$ 100 a receber. Se a entrega acontecer em abril, os R$ 150 entram no faturamento de abril.

O relatório permite comparar faturamento e lucro entre meses, conferir a margem de lucro, consultar o consumo de filamento e as horas de impressão e analisar os resultados por canal de origem.

## Configurações

![Parâmetros de custo e simulação de preço](docs/telas/configuracoes.jpg)

É possível ajustar a tarifa de energia, o consumo e o desgaste da impressora, o valor da hora de acabamento, as margens de falha e lucro, a validade dos orçamentos, as horas diárias de impressão e os lembretes automáticos. Alterações nos parâmetros de custo preservam os valores já salvos nos pedidos.
