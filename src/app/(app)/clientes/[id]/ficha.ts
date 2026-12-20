import { reais } from "@/lib/format";
import { FORMAS, aReceber, type Forma } from "../../pedidos/pagamentos";
import { MOTIVOS, diaDe, diasEntre, diasParado, formatarData, haDias, totaisPedido, type Canal } from "../../pedidos/tipos";
import { situacaoEmail, type Email } from "../emails";
import { DIAS_SUMIDO, resumoItens } from "../funil";

export type PedidoFicha = {
  id: string;
  numero: number;
  status: string;
  canal: Canal;
  data_entrega: string | null;
  desconto: number;
  created_at: string;
  entregue_em: string | null;
  contato_em: string | null;
  perdido_em: string | null;
  motivo_perda: string | null;
  aprovado_em: string | null;
  pedido_itens: { descricao: string; quantidade: number; preco_unitario: number; custo_unitario: number; ordem: number }[] | null;
  pagamentos: { id: string; valor: number; forma: Forma; pago_em: string; created_at: string }[] | null;
};
export type Nota = { id: string; texto: string; created_at: string };

export type Evento = {
  chave: string;
  tipo: "pedido" | "pagamento" | "nota" | "email";
  titulo: string;
  detalhe: string;
  quando: string;
  href?: string;
  /** id da nota, para excluir */
  nota?: string;
};

export function montarFicha(pedidos: PedidoFicha[], notas: Nota[], hoje: string, emails: Email[] = []) {
  const lista = pedidos.map((p) => {
    const total = totaisPedido(
      (p.pedido_itens ?? []).map((i) => ({ quantidade: Number(i.quantidade), preco_unitario: Number(i.preco_unitario), custo_unitario: Number(i.custo_unitario) })),
      Number(p.desconto),
    ).total;
    const pago = (p.pagamentos ?? []).reduce((s, x) => s + Number(x.valor), 0);
    return { ...p, total, resumo: resumoItens(p.pedido_itens), falta: aReceber({ status: p.status, total }, pago) };
  });
  type Item = (typeof lista)[number];
  const soma = (l: Item[]) => l.reduce((s, p) => s + p.total, 0);
  const fechados = lista.filter((p) => p.status !== "orcamento");
  const orcamentos = lista.filter((p) => p.status === "orcamento" && !p.perdido_em);
  const devendo = lista.filter((p) => p.falta > 0);

  // dia primeiro (o pagamento só tem data), depois a hora em que foi registrado
  const eventos: (Omit<Evento, "quando"> & { dia: string; ts: string })[] = [];
  for (const p of lista) {
    const href = `/pedidos/${p.id}`;
    const detalhe = `${p.resumo} · ${reais(p.total)}`;
    const add = (chave: string, ts: string, titulo: string, extra = "") =>
      eventos.push({ chave: `${chave}-${p.id}`, tipo: "pedido", titulo: `${titulo.replace("#", `#${p.numero}`)}`, detalhe: detalhe + extra, dia: diaDe(ts), ts, href });
    // fechado no mesmo dia em que nasceu: um evento só
    if (!p.aprovado_em || diaDe(p.aprovado_em) !== diaDe(p.created_at)) add("criado", p.created_at, "Orçamento # criado");
    if (p.aprovado_em) add("fechado", p.aprovado_em, "Pedido # fechado", p.data_entrega ? ` · entrega ${formatarData(p.data_entrega)}` : "");
    if (p.entregue_em) add("entregue", p.entregue_em, "Pedido # entregue");
    if (p.perdido_em) add("perdido", p.perdido_em, "Orçamento # perdido", ` · motivo: ${MOTIVOS.find((m) => m.valor === p.motivo_perda)?.rotulo.toLowerCase() ?? "outro"}`);
    for (const x of p.pagamentos ?? [])
      eventos.push({
        chave: `pago-${x.id}`,
        tipo: "pagamento",
        titulo: `Recebido ${reais(Number(x.valor))} · ${FORMAS.find((f) => f.valor === x.forma)?.rotulo ?? "Outro"}`,
        detalhe: `Pedido #${p.numero} · ${p.resumo}`,
        dia: x.pago_em,
        ts: x.created_at,
        href,
      });
  }
  for (const n of notas) eventos.push({ chave: `nota-${n.id}`, tipo: "nota", titulo: n.texto, detalhe: "Nota sua", dia: diaDe(n.created_at), ts: n.created_at, nota: n.id });
  for (const e of emails)
    eventos.push({ chave: `email-${e.id}`, tipo: "email", titulo: e.assunto, detalhe: `E-mail para ${e.para} · ${situacaoEmail(e)}`, dia: diaDe(e.enviado_em), ts: e.enviado_em });
  eventos.sort((a, b) => b.dia.localeCompare(a.dia) || Date.parse(b.ts) - Date.parse(a.ts));

  const porData = [...lista].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const ultimo = porData.length ? diasEntre(diaDe(porData[porData.length - 1].created_at), hoje) : null;
  return {
    total: soma(fechados),
    fechados: fechados.length,
    ticket: fechados.length ? soma(fechados) / fechados.length : 0,
    falta: devendo.reduce((s, p) => s + p.falta, 0),
    devendo: devendo.map((p) => p.numero),
    negociacao: soma(orcamentos),
    orcamentos: orcamentos.map((p) => p.numero),
    origem: porData[0]?.canal ?? null,
    ultimo,
    selo: ultimo != null && ultimo > DIAS_SUMIDO ? "Sumido" : fechados.length > 1 ? "Recorrente" : null,
    abertos: lista
      .filter((p) => (p.status === "orcamento" ? !p.perdido_em : p.status !== "entregue" || p.falta > 0))
      .sort((a, b) => b.numero - a.numero)
      .map((p) => ({
        id: p.id,
        numero: p.numero,
        resumo: p.resumo,
        status: p.status,
        detalhe:
          p.status === "orcamento"
            ? `${reais(p.total)} · ${p.contato_em ? "último contato" : "criado"} ${haDias(diasParado(p, hoje))}`
            : [p.status !== "entregue" && p.data_entrega ? `entrega ${formatarData(p.data_entrega)}` : "", p.falta > 0 ? `falta ${reais(p.falta)}` : "pago"].filter(Boolean).join(" · "),
      })),
    eventos: eventos.map(({ chave, tipo, titulo, detalhe, href, nota, dia }): Evento => ({
      chave,
      tipo,
      titulo,
      detalhe,
      href,
      nota,
      quando: dia === hoje ? "hoje" : formatarData(dia) + (dia.slice(0, 4) === hoje.slice(0, 4) ? "" : `/${dia.slice(2, 4)}`),
    })),
  };
}
