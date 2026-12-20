import { DIAS_PARADO, MOTIVOS, diaDe, diasEntre, diasParado, haDias, infoStatus, totaisPedido, type Canal, type Motivo } from "../pedidos/tipos";
import { prefereEmail } from "./emails";
import type { Lembrete } from "./lembretes/lembretes";

export type ClienteFunil = { id: string; nome: string; whatsapp: string | null; email?: string | null; tipo?: string; observacoes: string | null; created_at: string };
export type PedidoFunil = {
  id: string;
  numero: number;
  cliente_id: string | null;
  status: string;
  canal: Canal;
  desconto: number;
  created_at: string;
  contato_em: string | null;
  negociando: boolean;
  perdido_em: string | null;
  motivo_perda: Motivo | null;
  aprovado_em: string | null;
  pedido_itens: { descricao: string; quantidade: number; preco_unitario: number; custo_unitario: number; ordem: number }[] | null;
};

export type CardFunil = {
  id: string;
  href: string;
  nome: string;
  numero?: number;
  descricao: string;
  canal?: Canal;
  tempo: string;
  parado: boolean;
  valor?: number;
  whatsapp: string | null;
  clienteId: string | null;
  email: string | null;
  porEmail: boolean;
  /** já houve mensagem ou mudança de etapa depois da criação */
  contatado: boolean;
  negociando: boolean;
  /** lembrete criado pelo dono para este orçamento ou contato */
  lembrete?: { texto: string; agora: boolean };
};
export type ColunaFunil = { etapa: "contato" | "orcamento" | "negociando" | "fechado"; rotulo: string; qtd: number; soma: number; cards: CardFunil[]; rodape?: { texto: string; href: string } };

/** contato sem pedido sai do funil depois disso (continua na lista de clientes) */
const DIAS_CONTATO = 30;
export const DIAS_SUMIDO = 60;
const FECHADOS_VISIVEIS = 3;

/** "Vaso ×3" ou "Vaso ×3 + 2 itens" */
export function resumoItens(itens: { descricao: string; quantidade: number; ordem?: number }[] | null) {
  const [p, ...resto] = [...(itens ?? [])].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  if (!p) return "sem itens";
  return `${p.descricao}${p.quantidade > 1 ? ` ×${p.quantidade}` : ""}${resto.length ? ` + ${resto.length} ${resto.length === 1 ? "item" : "itens"}` : ""}`;
}

export function montarFunil(clientes: ClienteFunil[], pedidos: PedidoFunil[], hoje: string, lembretes: Lembrete[] = []) {
  const mes = hoje.slice(0, 7);
  const doMes = (ts: string | null) => !!ts && diaDe(ts).slice(0, 7) === mes;
  const cliente = new Map(clientes.map((c) => [c.id, c]));
  const textoTempo = (dias: number) => (dias >= DIAS_PARADO ? `parado ${dias} dias` : haDias(dias));

  const lembrete = (serve: (l: Lembrete) => boolean) => {
    const l = lembretes.find((x) => !x.auto && serve(x));
    return l && { texto: `${l.titulo} · ${l.grupo === "atrasado" ? "atrasado" : l.quando}`, agora: l.data <= hoje };
  };

  const comTotal = pedidos.map((p) => ({
    ...p,
    dias: diasParado(p, hoje),
    total: totaisPedido(
      (p.pedido_itens ?? []).map((i) => ({ quantidade: Number(i.quantidade), preco_unitario: Number(i.preco_unitario), custo_unitario: Number(i.custo_unitario) })),
      Number(p.desconto),
    ).total,
  }));
  type Com = (typeof comTotal)[number];
  const soma = (l: Com[]) => l.reduce((s, p) => s + p.total, 0);

  const card = (p: Com): CardFunil => {
    const c = p.cliente_id ? cliente.get(p.cliente_id) : undefined;
    const aberto = p.status === "orcamento";
    return {
      id: p.id,
      href: `/pedidos/${p.id}`,
      nome: c?.nome ?? "Sem cliente",
      numero: p.numero,
      descricao: resumoItens(p.pedido_itens),
      canal: p.canal,
      tempo: aberto ? textoTempo(p.dias) : infoStatus(p.status).rotulo.toLowerCase(),
      parado: aberto && p.dias >= DIAS_PARADO,
      valor: p.total,
      whatsapp: c?.whatsapp ?? null,
      clienteId: p.cliente_id,
      email: c?.email ?? null,
      porEmail: prefereEmail(c),
      contatado: !!p.contato_em,
      negociando: p.negociando,
      lembrete: aberto ? lembrete((l) => (l.pedidoId ? l.pedidoId === p.id : !!p.cliente_id && l.clienteId === p.cliente_id)) : undefined,
    };
  };

  // o mais parado primeiro: é o que precisa de atenção
  const abertos = comTotal.filter((p) => p.status === "orcamento" && !p.perdido_em).sort((a, b) => b.dias - a.dias);
  const enviados = abertos.filter((p) => !p.negociando);
  const negociando = abertos.filter((p) => p.negociando);
  const fechados = comTotal
    .filter((p) => p.status !== "orcamento" && doMes(p.aprovado_em))
    .sort((a, b) => b.aprovado_em!.localeCompare(a.aprovado_em!));
  const perdidos = comTotal.filter((p) => p.status === "orcamento" && doMes(p.perdido_em));

  const ultimoPedido = new Map<string, string>();
  for (const p of pedidos) {
    if (!p.cliente_id) continue;
    const dia = diaDe(p.created_at);
    if (dia > (ultimoPedido.get(p.cliente_id) ?? "")) ultimoPedido.set(p.cliente_id, dia);
  }
  const contatos = clientes
    .filter((c) => !ultimoPedido.has(c.id))
    .map((c) => ({ c, dias: diasEntre(diaDe(c.created_at), hoje) }))
    .filter((x) => x.dias <= DIAS_CONTATO)
    .sort((a, b) => b.dias - a.dias);

  const colunas: ColunaFunil[] = [
    {
      etapa: "contato",
      rotulo: "Contato",
      qtd: contatos.length,
      soma: 0,
      cards: contatos.map(({ c, dias }) => ({
        id: c.id,
        href: `/clientes/${c.id}`,
        nome: c.nome,
        descricao: c.observacoes?.trim() || "ainda sem pedido",
        tempo: textoTempo(dias),
        parado: dias >= DIAS_PARADO,
        whatsapp: c.whatsapp,
        clienteId: c.id,
        email: c.email ?? null,
        porEmail: prefereEmail(c),
        contatado: false,
        negociando: false,
        lembrete: lembrete((l) => l.clienteId === c.id),
      })),
    },
    { etapa: "orcamento", rotulo: "Orçamento enviado", qtd: enviados.length, soma: soma(enviados), cards: enviados.map(card) },
    { etapa: "negociando", rotulo: "Negociando", qtd: negociando.length, soma: soma(negociando), cards: negociando.map(card) },
    {
      etapa: "fechado",
      rotulo: "Fechados",
      qtd: fechados.length,
      soma: soma(fechados),
      cards: fechados.slice(0, FECHADOS_VISIVEIS).map(card),
      rodape: fechados.length > FECHADOS_VISIVEIS ? { texto: `+ ${fechados.length - FECHADOS_VISIVEIS} no mês`, href: "/pedidos?filtro=todos" } : undefined,
    },
  ];

  const decididos = fechados.length + perdidos.length;
  return {
    colunas,
    abertos: { qtd: abertos.length, soma: soma(abertos) },
    fechados: { qtd: fechados.length, soma: soma(fechados), decididos, conversao: decididos ? Math.round((fechados.length / decididos) * 100) : null },
    sumidos: [...ultimoPedido.values()].filter((dia) => diasEntre(dia, hoje) > DIAS_SUMIDO).length,
    perdidos: {
      qtd: perdidos.length,
      motivos: MOTIVOS.map((m) => ({ ...m, n: perdidos.filter((p) => p.motivo_perda === m.valor).length })).filter((m) => m.n),
    },
  };
}
