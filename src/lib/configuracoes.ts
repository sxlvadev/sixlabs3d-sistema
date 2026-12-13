export type Configuracoes = {
  tarifa_kwh: number;
  consumo_impressora_w: number;
  desgaste_por_hora: number;
  custo_hora_acabamento: number;
  margem_falha_pct: number;
  margem_lucro_padrao_pct: number;
  estoque_minimo_g: number;
  prazo_padrao_dias: number;
  validade_orcamento_dias: number;
  horas_impressao_dia: number;
};

type Campo = {
  chave: keyof Configuracoes;
  rotulo: string;
  ajuda: string;
  unidade: string;
  passo: string;
  inteiro?: boolean;
};

export const gruposConfig: { titulo: string; campos: Campo[] }[] = [
  {
    titulo: "Energia e máquina",
    campos: [
      { chave: "tarifa_kwh", rotulo: "Tarifa de energia", ajuda: "Valor do kWh na conta de luz, com impostos", unidade: "R$/kWh", passo: "0.0001" },
      { chave: "consumo_impressora_w", rotulo: "Consumo da impressora", ajuda: "Potência média durante a impressão", unidade: "W", passo: "1" },
      { chave: "desgaste_por_hora", rotulo: "Desgaste da máquina", ajuda: "Bico, mesa, correias e manutenção divididos por hora", unidade: "R$/h", passo: "0.01" },
      { chave: "horas_impressao_dia", rotulo: "Horas de impressão por dia", ajuda: "Quanto a impressora trabalha por dia, em média (previsão da fila)", unidade: "h/dia", passo: "0.5" },
    ],
  },
  {
    titulo: "Acabamento e margens",
    campos: [
      { chave: "custo_hora_acabamento", rotulo: "Hora de acabamento", ajuda: "Quanto vale sua hora de lixa, pintura e montagem", unidade: "R$/h", passo: "0.01" },
      { chave: "margem_falha_pct", rotulo: "Margem de falha", ajuda: "Acréscimo para cobrir impressões perdidas", unidade: "%", passo: "0.1" },
      { chave: "margem_lucro_padrao_pct", rotulo: "Margem de lucro padrão", ajuda: "Usada no preço estimado (100% = dobro do custo)", unidade: "%", passo: "1" },
    ],
  },
  {
    titulo: "Estoque e prazos",
    campos: [
      { chave: "estoque_minimo_g", rotulo: "Estoque mínimo de filamento", ajuda: "Abaixo disso o rolo aparece como acabando", unidade: "g", passo: "1", inteiro: true },
      { chave: "prazo_padrao_dias", rotulo: "Prazo padrão de entrega", ajuda: "Sugerido ao criar pedidos e no orçamento", unidade: "dias", passo: "1", inteiro: true },
      { chave: "validade_orcamento_dias", rotulo: "Validade do orçamento", ajuda: "Impresso no PDF do orçamento", unidade: "dias", passo: "1", inteiro: true },
    ],
  },
];
