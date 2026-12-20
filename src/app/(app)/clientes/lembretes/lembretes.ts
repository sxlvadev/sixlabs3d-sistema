import { linkWhatsApp, reais } from "@/lib/format";
import { aReceber } from "../../pedidos/pagamentos";
import { DIAS_PARADO, diaDe, diasEntre, formatarData, haDias, somarDias, totaisPedido } from "../../pedidos/tipos";
import { prefereEmail } from "../emails";
import { DIAS_SUMIDO, resumoItens } from "../funil";
import { assuntoEmail, mensagem, type Modelo } from "../mensagens";

const DIAS_POSVENDA = 7;
/** pós-venda que ninguém fez some depois disso */
const DIAS_LIMITE_POSVENDA = 21;
/** até onde os automáticos aparecem adiantados */
const DIAS_PROXIMOS = 7;

export const REGRAS = [
  { chave: "lembrete_orcamento", quando: `Orçamento sem resposta há ${DIAS_PARADO} dias`, entao: "Lembrar de retomar" },
  { chave: "lembrete_pronto", quando: "Pedido chegou em Pronto", entao: "Lembrar de avisar o cliente" },
  { chave: "lembrete_posvenda", quando: `Entregue há ${DIAS_POSVENDA} dias`, entao: "Lembrar do pós-venda" },
  { chave: "lembrete_sumido", quando: `Sem pedido há mais de ${DIAS_SUMIDO} dias`, entao: "Lembrar de chamar o cliente" },
] as const;
export type Regra = (typeof REGRAS)[number]["chave"];

export type ClienteLembrete = { id: string; nome: string; whatsapp: string | null; email?: string | null; tipo?: string };
export type PedidoLembrete = {
  id: string;
  numero: number;
  cliente_id: string | null;
  status: string;
  desconto: number;
  created_at: string;
  contato_em: string | null;
  perdido_em: string | null;
  entregue_em: string | null;
  pedido_itens: { descricao: string; quantidade: number; preco_unitario: number; custo_unitario: number; ordem: number }[] | null;
  pagamentos: { valor: number }[] | null;
};
export type LinhaLembrete = { id: string; chave: string | null; cliente_id: string | null; titulo: string | null; data: string; feito_em: string | null };

export type Lembrete = {
  /** "manual:<id>" ou a ocorrência do automático, ex.: "retomar:<pedido>:<dia do último contato>" */
  chave: string;
  auto: boolean;
  titulo: string;
  detalhe: string;
  cliente: string | null;
  clienteId: string | null;
  pedidoId: string | null;
  /** orçamento em aberto: mandar mensagem conta como contato */
  orcamento: boolean;
  href: string;
  whatsapp: string;
  email: string | null;
  porEmail: boolean;
  assunto: string;
  texto: string;
  data: string;
  quando: string;
  grupo: "atrasado" | "hoje" | "proximos" | "depois";
};

/** Atrasados e de hoje: o número que aparece no menu */
export const paraHoje = (l: Lembrete[]) => l.filter((x) => x.grupo === "atrasado" || x.grupo === "hoje");

function quandoTexto(data: string, hoje: string) {
  const dias = diasEntre(hoje, data);
  if (dias <= 0) return haDias(-dias);
  if (dias === 1) return "amanhã";
  const semana = new Date(data + "T12:00:00Z").toLocaleDateString("pt-BR", { timeZone: "UTC", weekday: "short" }).replace(".", "");
  return `${semana}, ${formatarData(data)}`;
}

export function montarLembretes(
  { clientes, pedidos, linhas, regras }: { clientes: ClienteLembrete[]; pedidos: PedidoLembrete[]; linhas: LinhaLembrete[]; regras: Record<Regra, boolean> },
  hoje: string,
): Lembrete[] {
  const cliente = new Map(clientes.map((c) => [c.id, c]));
  const guardado = new Map(linhas.filter((l) => l.chave).map((l) => [l.chave!, l]));
  const limite = somarDias(hoje, DIAS_PROXIMOS);
  const lista: Lembrete[] = [];

  const lidos = pedidos.map((p) => {
    const total = totaisPedido(
      (p.pedido_itens ?? []).map((i) => ({ quantidade: Number(i.quantidade), preco_unitario: Number(i.preco_unitario), custo_unitario: Number(i.custo_unitario) })),
      Number(p.desconto),
    ).total;
    const falta = aReceber({ status: p.status, total }, (p.pagamentos ?? []).reduce((s, x) => s + Number(x.valor), 0));
    return { ...p, total, falta, itens: resumoItens(p.pedido_itens), aberto: p.status === "orcamento" && !p.perdido_em };
  });
  type Lido = (typeof lidos)[number];

  const por = (l: { chave: string; auto: boolean; titulo: string; detalhe: string; data: string; modelo: Modelo; clienteId: string | null; pedido?: Lido }) => {
    const c = l.clienteId ? cliente.get(l.clienteId) : undefined;
    const texto = mensagem(l.modelo, { cliente: c?.nome ?? null, numero: l.pedido?.numero, itens: l.pedido?.itens, valor: l.pedido?.total, falta: l.pedido?.falta });
    lista.push({
      chave: l.chave,
      auto: l.auto,
      titulo: l.titulo,
      detalhe: l.detalhe,
      cliente: c?.nome ?? null,
      clienteId: l.clienteId,
      pedidoId: l.pedido?.id ?? null,
      orcamento: !!l.pedido?.aberto,
      href: l.pedido ? `/pedidos/${l.pedido.id}` : `/clientes/${l.clienteId}`,
      // sem número no cadastro, o WhatsApp abre para escolher a conversa
      whatsapp: linkWhatsApp(c?.whatsapp, texto) ?? `https://wa.me/?text=${encodeURIComponent(texto)}`,
      email: c?.email ?? null,
      porEmail: prefereEmail(c),
      assunto: assuntoEmail(l.pedido),
      texto,
      data: l.data,
      quando: quandoTexto(l.data, hoje),
      grupo: l.data < hoje ? "atrasado" : l.data === hoje ? "hoje" : l.data <= limite ? "proximos" : "depois",
    });
  };
  /** automático: some se já foi feito, muda de dia se foi adiado */
  const auto = (l: Omit<Parameters<typeof por>[0], "auto">) => {
    const g = guardado.get(l.chave);
    if (g?.feito_em) return;
    if (g) por({ ...l, data: g.data, auto: true });
    else if (l.data <= limite) por({ ...l, auto: true });
  };

  const comManual = new Set<string>();
  for (const l of linhas) {
    if (l.chave || l.feito_em || !l.titulo) continue;
    // "#31" no título liga o lembrete ao pedido, se for desse cliente
    const n = Number(l.titulo.match(/#(\d+)/)?.[1]);
    const p = lidos.find((x) => x.numero === n && x.cliente_id === l.cliente_id);
    if (p) comManual.add(p.id);
    por({
      chave: `manual:${l.id}`,
      auto: false,
      titulo: l.titulo,
      detalhe: !p ? "" : p.falta > 0 ? `Falta ${reais(p.falta)}` : `${p.itens} · ${reais(p.total)}`,
      data: l.data,
      modelo: !p ? "livre" : p.status === "orcamento" ? "retomar" : p.status === "pronto" ? "pronto" : p.falta > 0 ? "cobrar" : "livre",
      clienteId: l.cliente_id,
      pedido: p,
    });
  }

  const ultimoPedido = new Map<string, string>();
  for (const p of lidos) {
    const dia = diaDe(p.created_at);
    if (p.cliente_id && dia > (ultimoPedido.get(p.cliente_id) ?? "")) ultimoPedido.set(p.cliente_id, dia);
    const base = { clienteId: p.cliente_id, pedido: p };
    // quem já tem um lembrete seu para o mesmo orçamento não recebe o automático
    if (regras.lembrete_orcamento && p.aberto && !comManual.has(p.id)) {
      const contato = diaDe(p.contato_em ?? p.created_at);
      auto({
        ...base,
        chave: `retomar:${p.id}:${contato}`,
        titulo: `Retomar orçamento #${p.numero}`,
        detalhe: `${p.itens} · ${reais(p.total)} · ${p.contato_em ? "último contato" : "criado"} ${haDias(diasEntre(contato, hoje))}`,
        data: somarDias(contato, DIAS_PARADO),
        modelo: "retomar",
      });
    }
    // shortcut: sem a data em que ficou pronto, aparece como "hoje" até avisar; guardar pronto_em se precisar contar o atraso
    if (regras.lembrete_pronto && p.status === "pronto")
      auto({
        ...base,
        chave: `pronto:${p.id}`,
        titulo: `Avisar que o #${p.numero} está pronto`,
        detalhe: `${p.itens} · ${p.falta > 0 ? `falta ${reais(p.falta)}` : "pode retirar"}`,
        data: hoje,
        modelo: "pronto",
      });
    if (regras.lembrete_posvenda && p.status === "entregue" && p.entregue_em && diasEntre(diaDe(p.entregue_em), hoje) <= DIAS_LIMITE_POSVENDA)
      auto({
        ...base,
        chave: `posvenda:${p.id}`,
        titulo: `Pós-venda do #${p.numero}`,
        detalhe: `${p.itens} · pedir uma foto em uso`,
        data: somarDias(diaDe(p.entregue_em), DIAS_POSVENDA),
        modelo: "posvenda",
      });
  }
  if (regras.lembrete_sumido)
    for (const [id, dia] of ultimoPedido)
      auto({
        chave: `sumido:${id}:${dia}`,
        titulo: "Cliente sumido",
        detalhe: `Último pedido ${haDias(diasEntre(dia, hoje))}`,
        data: somarDias(dia, DIAS_SUMIDO + 1),
        modelo: "sumido",
        clienteId: id,
      });

  return lista.sort((a, b) => a.data.localeCompare(b.data) || Number(a.auto) - Number(b.auto) || a.titulo.localeCompare(b.titulo));
}
