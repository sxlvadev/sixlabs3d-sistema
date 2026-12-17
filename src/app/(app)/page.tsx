import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { Plus, TrendingDown, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { lerConfiguracoes } from "@/lib/dados";
import { reais } from "@/lib/format";
import { Icone } from "@/components/Icone";
import { diaDe, diasEntre, estaAtrasado, formatarData, haDias, hojeISO, infoStatus, somarDias, totaisPedido } from "./pedidos/tipos";
import { aReceber, lerPagos } from "./pedidos/pagamentos";
import { lerFila } from "./fila/dados";
import { formatarTempo } from "@/lib/custos";
import { nomeFilamento } from "./filamentos/tipos";
import CardImpressora from "@/components/CardImpressora";

type Linha = {
  id: string;
  numero: number;
  status: string;
  data_entrega: string | null;
  entregue_em: string | null;
  created_at: string;
  desconto: number;
  clientes: { nome: string } | null;
  pedido_itens: { quantidade: number; preco_unitario: number; custo_unitario: number }[];
};

type LinhaTotal = Linha & { total: number; lucro: number; falta: number };

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** 1º dia do mês anterior (YYYY-MM-01) */
function inicioMesAnterior(hoje: string) {
  const [a, m] = hoje.split("-").map(Number);
  return m === 1 ? `${a - 1}-12-01` : `${a}-${String(m - 1).padStart(2, "0")}-01`;
}

/** meia-noite de São Luís (UTC-3, sem horário de verão) para comparar com timestamptz */
const meiaNoite = (dia: string) => `${dia}T00:00:00-03:00`;

const itensNumericos = (p: Pick<Linha, "pedido_itens">) =>
  (p.pedido_itens ?? []).map((i) => ({
    quantidade: i.quantidade,
    preco_unitario: Number(i.preco_unitario),
    custo_unitario: Number(i.custo_unitario) || 0,
  }));

async function Painel() {
  const supabase = await createClient();
  const hoje = hojeISO();
  const inicioMes = hoje.slice(0, 8) + "01";
  const inicioAnterior = inicioMesAnterior(hoje);
  const fimSemana = somarDias(hoje, 7);

  const [{ data: pedidos, error }, { data: antigos }, { data: filamentos }, config, pagos] = await Promise.all([
    // só o que o painel usa: tudo em aberto + entregues deste mês e do anterior (comparação)
    supabase
      .from("pedidos")
      .select("id, numero, status, data_entrega, entregue_em, created_at, desconto, clientes(nome), pedido_itens(quantidade, preco_unitario, custo_unitario)")
      .or(`status.neq.entregue,entregue_em.gte.${meiaNoite(inicioAnterior)}`),
    // entregues mais antigos: só o necessário para saber se ainda devem algo
    supabase
      .from("pedidos")
      .select("id, status, desconto, pedido_itens(quantidade, preco_unitario)")
      .eq("status", "entregue")
      .or(`entregue_em.is.null,entregue_em.lt.${meiaNoite(inicioAnterior)}`),
    supabase.from("filamentos").select("id, material, cor, marca, cor_hex, gramas_restantes").eq("ativo", true).order("gramas_restantes"),
    lerConfiguracoes(),
    lerPagos(supabase),
  ]);
  if (error) throw new Error("Não foi possível carregar o painel.");
  const fila = (await lerFila(supabase, Number(config.horas_impressao_dia) || 12, hoje)) ?? [];
  const pagoDe = (id: string) => pagos?.get(id) ?? 0;

  const lista: LinhaTotal[] = ((pedidos ?? []) as unknown as Linha[]).map((p) => {
    const t = totaisPedido(itensNumericos(p), Number(p.desconto));
    return { ...p, total: t.total, lucro: t.lucro, falta: aReceber({ status: p.status, total: t.total }, pagoDe(p.id)) };
  });

  // faturamento = pedidos entregues no mês (fuso de São Luís)
  const entregueEm = (p: Linha) => (p.status === "entregue" && p.entregue_em ? diaDe(p.entregue_em) : "");
  const doMes = lista.filter((p) => entregueEm(p) >= inicioMes);
  const faturamento = doMes.reduce((s, p) => s + p.total, 0);
  const lucro = doMes.reduce((s, p) => s + p.lucro, 0);

  // comparação justa: mesmo trecho do mês anterior (dia 1 até o dia de hoje)
  const mesmoDiaAnterior = inicioAnterior.slice(0, 8) + hoje.slice(8);
  const faturamentoAnterior = lista
    .filter((p) => {
      const d = entregueEm(p);
      return d >= inicioAnterior && d < inicioMes && d <= mesmoDiaAnterior;
    })
    .reduce((s, p) => s + p.total, 0);
  const mesAnterior = MESES[Number(inicioAnterior.slice(5, 7)) - 1];

  const abertos = lista.filter((p) => p.status !== "entregue" && p.status !== "orcamento");
  const emAndamento = abertos.reduce((s, p) => s + p.total, 0);
  const atrasados = lista.filter((p) => estaAtrasado(p, hoje)).sort(porData);
  const prontos = lista.filter((p) => p.status === "pronto" && !estaAtrasado(p, hoje)).sort(porData);
  const semana = lista
    .filter((p) => ["aprovado", "produzindo", "acabamento"].includes(p.status) && p.data_entrega && p.data_entrega >= hoje && p.data_entrega <= fimSemana)
    .sort(porData);
  const orcamentos = lista.filter((p) => p.status === "orcamento");
  const orcamentoMaisVelho = orcamentos.reduce((m, p) => Math.max(m, diasEntre(diaDe(p.created_at), hoje)), 0);

  // inclui entregues de qualquer mês: dívida não some quando o mês vira
  const faltas = pagos
    ? [
        ...lista.map((p) => p.falta),
        ...(antigos ?? []).map((p) => aReceber({ status: p.status, total: totaisPedido(itensNumericos(p as Linha), Number(p.desconto)).total }, pagoDe(p.id))),
      ].filter((v) => v > 0)
    : [];
  const foraDoPrazo = fila.filter((p) => p.naoDaTempo).length;

  const minimo = Number(config.estoque_minimo_g) || 200;
  const baixos = (filamentos ?? []).filter((f) => Number(f.gramas_restantes) < minimo);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-linha bg-linha md:grid-cols-3">
        <Numero
          titulo={`Faturamento de ${MESES[Number(hoje.slice(5, 7)) - 1]}`}
          valor={reais(faturamento)}
          detalhe={`${doMes.length} entregue(s)`}
          destaque
          href="/relatorio"
          extra={<Variacao atual={faturamento} anterior={faturamentoAnterior} mes={mesAnterior} />}
        />
        <Numero titulo="Lucro do mês" valor={reais(lucro)} detalhe={faturamento > 0 ? `${Math.round((lucro / faturamento) * 100)}% do faturado` : "—"} href="/relatorio" />
        <Numero titulo="Em andamento" valor={reais(emAndamento)} detalhe={`${abertos.length} pedido(s) em produção`} href="/kanban" />
        <Numero
          titulo="A receber"
          valor={pagos ? reais(faltas.reduce((s, v) => s + v, 0)) : "—"}
          detalhe={`${faltas.length} pedido(s)`}
          alerta={faltas.length > 0}
          href="/pedidos?filtro=areceber"
        />
        <Numero
          titulo="Fila de impressão"
          valor={formatarTempo(fila.reduce((s, p) => s + p.minutos, 0))}
          detalhe={!fila.length ? "nada na fila" : foraDoPrazo ? `${foraDoPrazo} fora do prazo` : `até ${formatarData(fila[fila.length - 1].pronto)}`}
          alerta={foraDoPrazo > 0}
          href="/fila"
        />
        <Numero
          titulo="Orçamentos abertos"
          valor={String(orcamentos.length)}
          detalhe={orcamentos.length ? `mais antigo ${haDias(orcamentoMaisVelho)}` : "nenhum aguardando"}
          href="/pedidos?filtro=orcamento"
        />
      </div>

      <CardImpressora />

      <Bloco titulo="Atrasados" vazio="Nenhum pedido atrasado." alerta={atrasados.length > 0}>
        {atrasados.map((p) => (
          <LinhaPedido key={p.id} p={p} vermelho />
        ))}
      </Bloco>

      <Bloco titulo="Prontos para entregar" vazio="Nenhum pedido pronto esperando entrega.">
        {prontos.map((p) => (
          <LinhaPedido key={p.id} p={p} />
        ))}
      </Bloco>

      <Bloco titulo="Entregas nos próximos 7 dias" vazio="Nada em produção para entregar esta semana.">
        {semana.map((p) => (
          <LinhaPedido key={p.id} p={p} />
        ))}
      </Bloco>

      <Bloco titulo="Filamento acabando" vazio={`Todos os rolos acima de ${minimo} g.`} alerta={baixos.length > 0}>
        {baixos.map((f) => (
          <Link key={f.id} href={`/filamentos/${f.id}`} className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-zinc-50">
            <span className="size-3 shrink-0 rounded-full border border-linha" style={{ background: f.cor_hex ?? "transparent" }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{nomeFilamento(f)}</span>
            <b className="text-red-600">{Math.round(Number(f.gramas_restantes))} g</b>
          </Link>
        ))}
      </Bloco>
    </div>
  );
}

const porData = (a: { data_entrega: string | null }, b: { data_entrega: string | null }) =>
  (a.data_entrega ?? "").localeCompare(b.data_entrega ?? "");

function Variacao({ atual, anterior, mes }: { atual: number; anterior: number; mes: string }) {
  if (!anterior) return null;
  const pct = Math.round(((atual - anterior) / anterior) * 100);
  const subiu = pct >= 0;
  return (
    <p className={`mt-1 flex items-center gap-1 text-[11px] font-semibold ${subiu ? "text-green-700" : "text-red-600"}`}>
      <Icone i={subiu ? TrendingUp : TrendingDown} className="size-3.5" />
      {subiu ? "+" : ""}
      {pct}% <span className="font-normal text-cinza/50">vs {mes} até hoje</span>
    </p>
  );
}

function Numero({
  titulo,
  valor,
  detalhe,
  destaque,
  alerta,
  href,
  extra,
}: {
  titulo: string;
  valor: string;
  detalhe: string;
  destaque?: boolean;
  alerta?: boolean;
  href?: string;
  extra?: React.ReactNode;
}) {
  const conteudo = (
    <div className="h-full bg-superficie p-3 md:p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-cinza/55">{titulo}</p>
      <p className={`mt-1 text-xl font-bold md:text-2xl ${destaque ? "text-roxo" : "text-cinza"}`}>{valor}</p>
      <p className={`text-[11px] ${alerta ? "font-semibold text-amber-800" : "text-cinza/50"}`}>{detalhe}</p>
      {extra}
    </div>
  );
  return href ? (
    <Link href={href} className="block transition-colors hover:[&>div]:bg-zinc-50">
      {conteudo}
    </Link>
  ) : (
    conteudo
  );
}

function Bloco({ titulo, vazio, alerta, children }: { titulo: string; vazio: string; alerta?: boolean; children: React.ReactNode[] }) {
  return (
    <section className={`overflow-hidden rounded-lg border bg-superficie ${alerta ? "border-red-200" : "border-linha"}`}>
      <h2
        className={`flex items-center justify-between border-b px-3 py-2 text-xs font-bold uppercase tracking-wide ${
          alerta ? "border-red-100 bg-red-50 text-red-700" : "border-linha text-cinza/70"
        }`}
      >
        {titulo}
        {children.length > 0 && <span>{children.length}</span>}
      </h2>
      {children.length ? <div className="divide-y divide-zinc-100">{children}</div> : <p className="px-3 py-3 text-sm text-cinza/50">{vazio}</p>}
    </section>
  );
}

function LinhaPedido({ p, vermelho }: { p: LinhaTotal; vermelho?: boolean }) {
  const st = infoStatus(p.status);
  // só cobra a partir do "Pronto" (antes disso é sinal/adiantamento)
  const cobrar = (p.status === "pronto" || p.status === "entregue") && p.falta > 0;
  return (
    <Link href={`/pedidos/${p.id}`} className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-zinc-50">
      <span className="text-xs font-bold text-cinza/50">#{p.numero}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate">{p.clientes?.nome ?? "Sem cliente"}</span>
        {cobrar && <span className="block text-[11px] font-semibold text-amber-800">falta receber {reais(p.falta)}</span>}
      </span>
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cor}`}>{st.rotulo}</span>
      <span className={`w-12 text-right text-xs ${vermelho ? "font-bold text-red-600" : "text-cinza/60"}`}>{formatarData(p.data_entrega)}</span>
      <b className="w-20 text-right text-xs">{reais(p.total)}</b>
    </Link>
  );
}

/** Esqueleto no formato do painel enquanto os dados chegam */
function PainelCarregando() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Carregando painel">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-linha bg-linha md:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="bg-superficie p-3 md:p-4">
            <div className="h-2.5 w-24 animate-pulse rounded bg-zinc-100" />
            <div className="mt-2.5 h-6 w-28 animate-pulse rounded bg-zinc-100 md:h-7" />
            <div className="mt-2 h-2.5 w-16 animate-pulse rounded bg-zinc-100" />
          </div>
        ))}
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-lg border border-linha bg-superficie">
          <div className="border-b border-linha px-3 py-2.5">
            <div className="h-2.5 w-32 animate-pulse rounded bg-zinc-100" />
          </div>
          <div className="space-y-2 px-3 py-3">
            <div className="h-3 w-full animate-pulse rounded bg-zinc-100" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-zinc-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function DataDeHoje() {
  await io(); // a data é a do momento da visita, não a do build
  const texto = new Date().toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza", weekday: "long", day: "numeric", month: "long" });
  return <p className="text-xs text-cinza/55 first-letter:uppercase">{texto}</p>;
}

export default function Inicio() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Painel</h1>
          <Suspense fallback={<p className="h-4" />}>
            <DataDeHoje />
          </Suspense>
        </div>
        <Link href="/pedidos/novo" className="flex items-center gap-1.5 rounded-md bg-roxo px-4 py-2.5 text-sm font-semibold text-white hover:bg-roxo-escuro">
          <Icone i={Plus} className="size-4" /> Pedido
        </Link>
      </div>
      <Suspense fallback={<PainelCarregando />}>
        <Painel />
      </Suspense>
    </div>
  );
}
