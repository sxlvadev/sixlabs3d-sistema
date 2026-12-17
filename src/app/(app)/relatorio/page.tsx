import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { reais } from "@/lib/format";
import { formatarTempo } from "@/lib/custos";
import { Cabecalho, TituloBloco } from "@/components/Cabecalho";
import { CANAIS, diaDe, diasEntre, gramasItem, hojeISO, minutosImpressao, porBandeja, totaisPedido } from "../pedidos/tipos";

type Linha = {
  canal: string;
  desconto: number;
  entregue_em: string;
  created_at: string;
  pedido_itens: { quantidade: number; preco_unitario: number; custo_unitario: number; peso_g: number; tempo_min: number; pecas_por_bandeja?: number | null; filamento_id: string | null; cores?: { filamento_id: string | null; peso_g: number }[] | null; purga_g?: number | null; variacoes?: { filamento_id: string | null; quantidade: number; extras?: (string | null)[] }[] | null }[];
};

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-12" + n meses */
function somarMeses(mes: string, n: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}
const mesDe = (ts: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(new Date(ts)).slice(0, 7);
const rotuloMes = (mes: string, longo = false) => {
  const i = Number(mes.slice(5, 7)) - 1;
  return longo ? `${MESES_LONGOS[i]} de ${mes.slice(0, 4)}` : `${MESES[i]}/${mes.slice(2, 4)}`;
};

async function Relatorio({ mes }: { mes: string }) {
  const supabase = await createClient();
  const inicio = somarMeses(mes, -5);
  // margem de 1 dia por causa do fuso; o filtro fino é pelo mesDe()
  const desde = new Date(Date.UTC(Number(inicio.slice(0, 4)), Number(inicio.slice(5, 7)) - 1, 0)).toISOString();
  const ate = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 2)).toISOString();

  const [{ data }, { data: rolos }] = await Promise.all([
    supabase
      .from("pedidos")
      .select("canal, desconto, entregue_em, created_at, pedido_itens(quantidade, preco_unitario, custo_unitario, peso_g, tempo_min, pecas_por_bandeja, filamento_id, cores, purga_g, variacoes)")
      .eq("status", "entregue")
      .gte("entregue_em", desde)
      .lt("entregue_em", ate),
    supabase.from("filamentos").select("id, preco_kg, ativo"),
  ]);

  const precoRolo = new Map((rolos ?? []).map((r) => [r.id, Number(r.preco_kg)]));
  const ativos = (rolos ?? []).filter((r) => r.ativo && Number(r.preco_kg) > 0);
  const precoMedio = ativos.length ? ativos.reduce((s, r) => s + Number(r.preco_kg), 0) / ativos.length : 0;

  const pedidos = ((data ?? []) as unknown as Linha[]).map((p) => {
    const itens = p.pedido_itens.map((i) => ({
      quantidade: Number(i.quantidade),
      preco_unitario: Number(i.preco_unitario),
      custo_unitario: Number(i.custo_unitario),
    }));
    const t = totaisPedido(itens, Number(p.desconto));
    let gramas = 0, minutos = 0, filamentoR$ = 0;
    for (const i of p.pedido_itens) {
      const qtd = Number(i.quantidade);
      const preco = (id: string | null) => (id && precoRolo.get(id)) || precoMedio;
      // peças em cores diferentes: preço médio da cor principal pelas quantidades
      const vars = (Array.isArray(i.variacoes) ? i.variacoes : []).filter((v) => Number(v.quantidade) > 0);
      const qVars = vars.reduce((s, v) => s + Number(v.quantidade), 0);

      const extras = (Array.isArray(i.cores) ? i.cores : []).map((c) => ({ id: c.filamento_id, g: Number(c.peso_g) || 0 }));
      const gExtras = extras.reduce((s, c) => s + c.g, 0);
      const peso = Number(i.peso_g) || 0;
      const purga = Number(i.purga_g) || 0;
      const gPrincipal = Math.max(peso - gExtras - purga, 0);
      const semPurga = gPrincipal + gExtras;
      // preço médio das cores (a purga se espalha entre elas) × peso total com purga
      // preço/kg médio de uma peça com os rolos dados (cor 1 + extras)
      const precoPeca = (cor1: string | null, rolosExtras: (string | null)[]) =>
        semPurga > 0 ? (gPrincipal * preco(cor1) + extras.reduce((s, c, k) => s + c.g * preco(rolosExtras[k] ?? c.id), 0)) / semPurga : preco(cor1);
      const precoMedioItem = qVars
        ? vars.reduce((s, v) => s + precoPeca(v.filamento_id, v.extras ?? []) * Number(v.quantidade), 0) / qVars
        : precoPeca(i.filamento_id, []);
      // peso e tempo são da bandeja: gramas proporcionais às peças, tempo por bandeja impressa
      gramas += gramasItem({ quantidade: qtd, peso_g: peso, pecas_por_bandeja: i.pecas_por_bandeja });
      minutos += minutosImpressao({ quantidade: qtd, tempo_min: Number(i.tempo_min), pecas_por_bandeja: i.pecas_por_bandeja });
      filamentoR$ += ((peso * precoMedioItem) / 1000) * (qtd / porBandeja(i));
    }
    return { mes: mesDe(p.entregue_em), dias: Math.max(0, diasEntre(diaDe(p.created_at), diaDe(p.entregue_em))), canal: p.canal, total: t.total, lucro: t.lucro, gramas, minutos, filamentoR$ };
  });

  const meses = Array.from({ length: 6 }, (_, i) => somarMeses(inicio, i));
  const porMes = meses.map((m) => {
    const lista = pedidos.filter((p) => p.mes === m);
    return {
      mes: m,
      qtd: lista.length,
      total: lista.reduce((s, p) => s + p.total, 0),
      lucro: lista.reduce((s, p) => s + p.lucro, 0),
    };
  });
  const atual = pedidos.filter((p) => p.mes === mes);
  const r = porMes[5];
  const anterior = porMes[4];
  const ticket = r.qtd ? r.total / r.qtd : 0;
  const ticketAnt = anterior.qtd ? anterior.total / anterior.qtd : 0;
  const gramas = atual.reduce((s, p) => s + p.gramas, 0);
  const minutos = atual.reduce((s, p) => s + p.minutos, 0);
  const filamentoR$ = atual.reduce((s, p) => s + p.filamentoR$, 0);
  const prazoMedio = atual.length ? atual.reduce((s, p) => s + p.dias, 0) / atual.length : null;
  const maior = Math.max(...porMes.map((m) => m.total), 1);

  const canais = CANAIS.map((c) => {
    const lista = atual.filter((p) => p.canal === c.valor);
    return { ...c, qtd: lista.length, total: lista.reduce((s, p) => s + p.total, 0) };
  }).sort((a, b) => b.total - a.total);

  const nomeAnt = MESES_LONGOS[Number(anterior.mes.slice(5, 7)) - 1];
  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Numero titulo="Faturamento" valor={reais(r.total)} detalhe={variacao(r.total, anterior.total, nomeAnt)} destaque />
        <Numero titulo="Lucro" valor={reais(r.lucro)} detalhe={r.total > 0 ? `${Math.round((r.lucro / r.total) * 100)}% do faturado` : "—"} />
        <Numero titulo="Entregues" valor={String(r.qtd)} detalhe={`${anterior.qtd} em ${nomeAnt}`} />
        <Numero titulo="Ticket médio" valor={reais(ticket)} detalhe={variacao(ticket, ticketAnt, nomeAnt)} />
      </section>

      <section className="rounded-xl bg-superficie">
        <TituloBloco>
          Últimos 6 meses
          <span className="flex gap-3.5 font-medium tracking-normal text-cinza/60 normal-case">
            <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-xs bg-roxo" />lucro</span>
            <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-xs bg-roxo-claro" />custo</span>
          </span>
        </TituloBloco>
        <div className="flex h-[220px] items-end gap-3 px-4 pt-5 pb-3 md:gap-6 md:px-6" role="list">
          {porMes.map((m) => {
            const atualMes = m.mes === mes;
            return (
              <Link
                key={m.mes}
                href={`/relatorio?mes=${m.mes}`}
                role="listitem"
                aria-label={`${rotuloMes(m.mes, true)}: ${reais(m.total)}, lucro ${reais(m.lucro)}, ${m.qtd} pedidos`}
                className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span className={`text-[11px] font-bold whitespace-nowrap md:text-xs ${atualMes ? "text-roxo" : "text-cinza/60"}`}>{m.total ? reais(m.total).replace(",00", "") : "—"}</span>
                <span
                  className="flex w-full max-w-16 flex-col overflow-hidden rounded-t group-hover:brightness-110"
                  style={{ height: `${Math.max((m.total / maior) * 100, 2)}%` }}
                >
                  <span className="flex-1 bg-roxo-claro" />
                  <span className="bg-roxo" style={{ height: m.total ? `${Math.max((m.lucro / m.total) * 100, 0)}%` : 0 }} />
                </span>
                <span className={`text-xs capitalize ${atualMes ? "font-extrabold text-roxo" : "font-medium text-cinza/60"}`}>{MESES[Number(m.mes.slice(5, 7)) - 1]}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap gap-4">
        <section className="flex-[1_1_320px] rounded-xl bg-superficie pb-2">
          <TituloBloco>Produção</TituloBloco>
          <dl className="text-sm">
            <Item rotulo="Horas de impressão" valor={formatarTempo(Math.round(minutos))} />
            <Item rotulo="Filamento gasto" valor={gramas >= 1000 ? `${(gramas / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} kg` : `${Math.round(gramas)} g`} />
            <Item rotulo="Custo do filamento" valor={reais(filamentoR$)} />
            <Item rotulo="Tempo médio até a entrega" valor={prazoMedio == null ? "—" : `${prazoMedio.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ${prazoMedio === 1 ? "dia" : "dias"}`} />
          </dl>
          <p className="px-4 pt-1 text-[11px] text-cinza/50">Pelos pesos e tempos dos itens entregues no mês. Tempo até a entrega: da criação do pedido até marcar Entregue.</p>
        </section>

        <section className="flex-[1_1_320px] rounded-xl bg-superficie pb-2">
          <TituloBloco>Canais</TituloBloco>
          <ul className="text-sm">
            {canais.map((c) => (
              <li key={c.valor} className="px-4 py-[11px]">
                <div className="flex justify-between gap-2">
                  <span>
                    {c.rotulo} <span className="text-xs text-cinza/60">· {c.qtd === 1 ? "1 pedido" : c.qtd ? `${c.qtd} pedidos` : "0"}</span>
                  </span>
                  <b>{reais(c.total)}</b>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-zinc-100">
                  <div className="h-full rounded-full bg-roxo" style={{ width: `${r.total ? (c.total / r.total) * 100 : 0}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function variacao(atual: number, antes: number, nomeAnt: string) {
  if (!antes) return atual ? `sem base em ${nomeAnt}` : "—";
  const p = Math.round(((atual - antes) / antes) * 100);
  return `${p > 0 ? "↑" : p < 0 ? "↓" : "="} ${Math.abs(p)}% vs. ${nomeAnt}`;
}

function Numero({ titulo, valor, detalhe, destaque }: { titulo: string; valor: string; detalhe: string; destaque?: boolean }) {
  return (
    <div className="min-w-0 rounded-lg bg-superficie px-4 py-3.5">
      <p className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase">{titulo}</p>
      <p className={`mt-1 truncate text-xl font-extrabold md:text-[22px] ${destaque ? "text-roxo" : ""}`}>{valor}</p>
      <p className="text-xs text-cinza/60">{detalhe}</p>
    </div>
  );
}

function Item({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex justify-between gap-3 px-4 py-[11px]">
      <dt className="text-cinza/75">{rotulo}</dt>
      <dd className="font-bold">{valor}</dd>
    </div>
  );
}

async function Conteudo({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const pedido = (await searchParams).mes ?? "";
  await io(); // "hoje" muda a cada requisição
  const hojeDia = hojeISO();
  const hoje = hojeDia.slice(0, 7);
  const mes = /^\d{4}-\d{2}$/.test(pedido) && pedido <= hoje ? pedido : hoje;
  const nome = MESES_LONGOS[Number(mes.slice(5, 7)) - 1];
  const diasNoMes = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 0)).getUTCDate();
  const botao = "grid size-10 place-items-center rounded-md text-cinza/75 hover:bg-zinc-50";
  return (
    <>
      <Cabecalho
        titulo="Relatório"
        resumo={mes === hoje ? `Pedidos entregues no mês · ${nome} ainda em andamento (${Number(hojeDia.slice(8))} de ${diasNoMes} dias)` : `Pedidos entregues em ${nome}`}
      >
        <div className="flex items-center gap-1 rounded-lg bg-superficie p-[3px]">
          <Link href={`/relatorio?mes=${somarMeses(mes, -1)}`} aria-label="Mês anterior" className={botao}>
            <ChevronLeft className="size-4" strokeWidth={2.5} />
          </Link>
          <span className="px-2 text-sm font-bold first-letter:uppercase">{rotuloMes(mes, true)}</span>
          {mes < hoje ? (
            <Link href={`/relatorio?mes=${somarMeses(mes, 1)}`} aria-label="Próximo mês" className={botao}>
              <ChevronRight className="size-4" strokeWidth={2.5} />
            </Link>
          ) : (
            <span className={`${botao} opacity-40`} aria-hidden>
              <ChevronRight className="size-4" strokeWidth={2.5} />
            </span>
          )}
        </div>
      </Cabecalho>
      <Relatorio mes={mes} />
    </>
  );
}

export default function RelatorioPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Suspense
        fallback={
          <>
            <Cabecalho titulo="Relatório" />
            <p className="text-sm text-cinza/60">Carregando...</p>
          </>
        }
      >
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
