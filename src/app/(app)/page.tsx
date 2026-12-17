import Link from "next/link";
import { Suspense } from "react";
import { AlertTriangle, Check, Clock, Columns3, FileText, Wallet, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { lerConfiguracoes } from "@/lib/dados";
import { reais } from "@/lib/format";
import { diasEntre, estaAtrasado, formatarData, hojeISO, infoStatus, somarDias, totaisPedido } from "./pedidos/tipos";
import { aReceber, lerPagos } from "./pedidos/pagamentos";
import { lerFila } from "./fila/dados";
import { formatarTempo } from "@/lib/custos";
import { nomeFilamento } from "./filamentos/tipos";
import CardImpressora from "@/components/CardImpressora";
import { BotaoNovo, Cabecalho, TituloBloco } from "@/components/Cabecalho";
import { Icone } from "@/components/Icone";

type Linha = {
  id: string;
  numero: number;
  status: string;
  data_entrega: string | null;
  entregue_em: string | null;
  desconto: number;
  clientes: { nome: string } | null;
  pedido_itens: { quantidade: number; preco_unitario: number; custo_unitario: number }[];
};

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const plural = (n: number, palavra: string) => `${n} ${palavra}${n === 1 ? "" : "s"}`;
const juntar = (nomes: string[]) => (nomes.length > 3 ? `${nomes.slice(0, 3).join(", ")} e mais ${nomes.length - 3}` : nomes.join(", "));

/** "Quinta-feira, 17 de dezembro" */
const dataPorExtenso = (iso: string) => {
  const t = new Date(iso + "T12:00:00Z").toLocaleDateString("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};
const diaSemana = (iso: string) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("pt-BR", { timeZone: "UTC", weekday: "short" }).replace(".", "").toUpperCase();
const quando = (dias: number) => (dias <= 0 ? "hoje" : dias === 1 ? "amanhã" : `em ${dias} dias`);

async function Painel() {
  const supabase = await createClient();
  const hoje = hojeISO();
  const inicioMes = hoje.slice(0, 8) + "01";
  const fimSemana = somarDias(hoje, 7);

  const [{ data: pedidos }, { data: filamentos }, config, pagos] = await Promise.all([
    supabase
      .from("pedidos")
      .select("id, numero, status, data_entrega, entregue_em, desconto, clientes(nome), pedido_itens(quantidade, preco_unitario, custo_unitario)"),
    supabase.from("filamentos").select("id, material, cor, marca, gramas_restantes").eq("ativo", true).order("gramas_restantes"),
    lerConfiguracoes(),
    lerPagos(supabase),
  ]);
  const fila = (await lerFila(supabase, Number(config.horas_impressao_dia) || 12, hoje)) ?? [];

  const lista = ((pedidos ?? []) as unknown as Linha[]).map((p) => ({
    ...p,
    totais: totaisPedido(
      p.pedido_itens.map((i) => ({ quantidade: i.quantidade, preco_unitario: Number(i.preco_unitario), custo_unitario: Number(i.custo_unitario) })),
      Number(p.desconto),
    ),
  }));

  // faturamento = pedidos entregues neste mês (fuso de São Luís)
  const doMes = lista.filter((p) => p.status === "entregue" && p.entregue_em && hojeDe(p.entregue_em) >= inicioMes);
  const faturamento = doMes.reduce((s, p) => s + p.totais.total, 0);
  const lucro = doMes.reduce((s, p) => s + p.totais.lucro, 0);
  const margem = faturamento > 0 ? Math.round((lucro / faturamento) * 100) : 0;

  const abertos = lista.filter((p) => p.status !== "entregue" && p.status !== "orcamento");
  const emAndamento = abertos.reduce((s, p) => s + p.totais.total, 0);
  const atrasados = lista.filter((p) => estaAtrasado(p, hoje)).sort(porData);
  const semana = lista
    .filter((p) => p.status !== "entregue" && p.status !== "orcamento" && p.data_entrega && p.data_entrega >= hoje && p.data_entrega <= fimSemana)
    .sort(porData);
  const orcamentos = lista.filter((p) => p.status === "orcamento").length;

  // inclui entregues de qualquer mês: dívida não some quando o mês vira
  const faltas = pagos ? lista.map((p) => aReceber({ status: p.status, total: p.totais.total }, pagos.get(p.id) ?? 0)).filter((v) => v > 0) : [];
  const tempoFila = formatarTempo(fila.reduce((s, p) => s + p.minutos, 0));
  const foraDoPrazo = fila.filter((p) => p.naoDaTempo).length;

  const minimo = Number(config.estoque_minimo_g) || 200;
  const baixos = (filamentos ?? []).filter((f) => Number(f.gramas_restantes) < minimo);

  const alertas: Alerta[] = [
    atrasados.length
      ? { aviso: true, titulo: `${plural(atrasados.length, "pedido")} ${atrasados.length === 1 ? "atrasado" : "atrasados"}`, detalhe: juntar(atrasados.map((p) => `#${p.numero} ${p.clientes?.nome ?? "Sem cliente"}`)), href: "/pedidos?filtro=atrasados" }
      : { titulo: "Nenhum pedido atrasado", detalhe: "Todos dentro do prazo" },
    baixos.length
      ? { aviso: true, titulo: `${plural(baixos.length, "rolo")} acabando`, detalhe: juntar(baixos.map((f) => `${nomeFilamento(f)} · ${Math.round(Number(f.gramas_restantes))} g`)), href: "/filamentos" }
      : { titulo: "Filamento em dia", detalhe: `Todos os rolos acima de ${minimo} g` },
    foraDoPrazo
      ? { aviso: true, titulo: `${plural(foraDoPrazo, "pedido")} não ${foraDoPrazo === 1 ? "cabe" : "cabem"} no prazo`, detalhe: `Pela fila atual de ${tempoFila}`, href: "/fila" }
      : { titulo: "Fila dentro do prazo", detalhe: fila.length ? `Tudo pronto até ${formatarData(fila[fila.length - 1].pronto)}` : "Nada na fila de impressão" },
  ];

  return (
    <>
      <Cabecalho antes={dataPorExtenso(hoje)} titulo="Painel">
        <BotaoNovo />
      </Cabecalho>

      <div className="space-y-4">
        {/* números do mês: blocos separados por espaço, o faturamento ocupa duas linhas no computador */}
        <section className="grid grid-cols-2 gap-2 md:grid-cols-[1.4fr_1fr_1fr]">
          <Link href="/relatorio" className="col-span-2 flex flex-col gap-1.5 rounded-lg bg-superficie p-5 hover:brightness-[1.03] md:col-span-1 md:row-span-2">
            <p className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase">Faturamento de {MESES[Number(hoje.slice(5, 7)) - 1]}</p>
            <p className="text-4xl font-extrabold tracking-tight text-roxo md:text-[40px]">{reais(faturamento)}</p>
            <p className="text-xs text-cinza/60">{plural(doMes.length, "pedido")} {doMes.length === 1 ? "entregue" : "entregues"} no mês</p>
            <div className="min-h-3 flex-1" />
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-cinza/75">
                Lucro <b className="text-cinza">{reais(lucro)}</b>
              </span>
              {faturamento > 0 && <b className="text-roxo">{margem}% de margem</b>}
            </div>
            <div className="flex h-2 overflow-hidden rounded bg-zinc-100" role="img" aria-label={`Lucro é ${margem}% do faturado`}>
              <div className="bg-roxo" style={{ width: `${Math.max(0, Math.min(100, margem))}%` }} />
            </div>
            <div className="mt-1 flex justify-between text-[11px] text-cinza/60">
              <span>lucro</span>
              <span>custo {reais(faturamento - lucro)}</span>
            </div>
          </Link>
          <Numero icone={Columns3} titulo="Em andamento" valor={reais(emAndamento)} detalhe={`${plural(abertos.length, "pedido")} em produção`} href="/kanban" />
          <Numero
            icone={Wallet}
            titulo="A receber"
            valor={pagos ? reais(faltas.reduce((s, v) => s + v, 0)) : "—"}
            detalhe={faltas.length ? `${plural(faltas.length, "pedido")} para cobrar` : "nada para cobrar"}
            destaque={faltas.length > 0}
            href="/pedidos?filtro=areceber"
          />
          <Numero
            icone={Clock}
            titulo="Fila de impressão"
            valor={tempoFila}
            detalhe={!fila.length ? "nada na fila" : foraDoPrazo ? `${foraDoPrazo} fora do prazo` : `até ${formatarData(fila[fila.length - 1].pronto)}`}
            destaque={foraDoPrazo > 0}
            href="/fila"
          />
          <Numero icone={FileText} titulo="Orçamentos" valor={String(orcamentos)} detalhe="aguardando resposta" href="/pedidos?filtro=orcamento" />
        </section>

        <div className="flex flex-wrap gap-4">
          <div className="min-w-0 flex-[3_1_420px]">
            <CardImpressora />
          </div>
          <section className="min-w-0 flex-[2_1_260px] overflow-hidden rounded-xl bg-superficie">
            <TituloBloco>Alertas</TituloBloco>
            {alertas.map((a) => (
              <LinhaAlerta key={a.titulo} {...a} />
            ))}
          </section>
        </div>

        <section className="overflow-hidden rounded-xl bg-superficie pb-2">
          <TituloBloco>
            <span className="md:hidden">Próximos 7 dias</span>
            <span className="max-md:hidden">Entregas nos próximos 7 dias</span>
            {semana.length > 0 && (
              <span className="whitespace-nowrap text-cinza">
                {semana.length} · {reais(semana.reduce((s, p) => s + p.totais.total, 0))}
              </span>
            )}
          </TituloBloco>
          {semana.length ? (
            semana.map((p) => <LinhaEntrega key={p.id} p={p} dias={diasEntre(hoje, p.data_entrega!)} />)
          ) : (
            <p className="px-4 py-3 text-sm text-cinza/60">Nada para entregar esta semana.</p>
          )}
        </section>
      </div>
    </>
  );
}

const porData = (a: { data_entrega: string | null }, b: { data_entrega: string | null }) =>
  (a.data_entrega ?? "").localeCompare(b.data_entrega ?? "");

/** timestamp → YYYY-MM-DD no fuso de São Luís */
const hojeDe = (ts: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(new Date(ts));

function Numero({ icone, titulo, valor, detalhe, destaque, href }: { icone: LucideIcon; titulo: string; valor: string; detalhe: string; destaque?: boolean; href: string }) {
  return (
    <Link href={href} className="flex flex-col gap-1 rounded-lg bg-superficie p-4 hover:brightness-[1.03]">
      <p className="flex items-start gap-1.5 text-[11px] font-bold tracking-wider text-cinza/75 uppercase">
        <Icone i={icone} className="mt-px size-3.5 shrink-0" />
        <span>{titulo}</span>
      </p>
      <p className="mt-0.5 text-2xl font-extrabold tracking-tight">{valor}</p>
      <p className={`text-xs ${destaque ? "font-bold text-roxo" : "text-cinza/60"}`}>{detalhe}</p>
    </Link>
  );
}

type Alerta = { titulo: string; detalhe: string; aviso?: boolean; href?: string };

function LinhaAlerta({ titulo, detalhe, aviso, href }: Alerta) {
  const conteudo = (
    <>
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-roxo-claro text-roxo">
        <Icone i={aviso ? AlertTriangle : Check} className="size-[15px]" />
      </span>
      <span className="min-w-0">
        <span className={`block text-sm ${aviso ? "font-bold" : "font-semibold"}`}>{titulo}</span>
        <span className="mt-0.5 block text-xs text-cinza/60">{detalhe}</span>
      </span>
    </>
  );
  const classe = "flex items-start gap-3 px-4 py-3.5";
  return href ? (
    <Link href={href} className={`${classe} hover:bg-zinc-50`}>
      {conteudo}
    </Link>
  ) : (
    <div className={classe}>{conteudo}</div>
  );
}

function LinhaEntrega({ p, dias }: { p: Linha & { totais: { total: number } }; dias: number }) {
  const st = infoStatus(p.status);
  return (
    <Link href={`/pedidos/${p.id}`} className="flex items-center gap-3.5 px-4 py-2 hover:bg-zinc-50">
      <span className="w-12 shrink-0 rounded-md bg-zinc-50 py-1 text-center">
        <span className="block text-[10px] font-bold tracking-wider text-roxo">{diaSemana(p.data_entrega!)}</span>
        <span className="block text-base leading-tight font-extrabold">{p.data_entrega!.slice(8, 10)}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">
          <span className="font-bold text-cinza/60">#{p.numero}</span> {p.clientes?.nome ?? "Sem cliente"}
        </span>
        <span className="mt-0.5 block text-xs text-cinza/60">
          {quando(dias)}
          <span className="md:hidden">
            {" · "}
            <b className="text-roxo">{st.rotulo}</b>
          </span>
        </span>
      </span>
      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold max-md:hidden ${st.cor}`}>{st.rotulo}</span>
      <b className="w-[84px] shrink-0 text-right text-sm whitespace-nowrap md:w-[88px]">{reais(p.totais.total)}</b>
    </Link>
  );
}

export default function Inicio() {
  return (
    <div className="relative mx-auto max-w-[1000px]">
      {/* textura topográfica no canto, sumindo para o centro */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-5 -right-4 -left-4 h-[220px] bg-[url(/marca/textura.svg)] bg-size-[96px] opacity-55 [mask-image:radial-gradient(ellipse_70%_100%_at_100%_0%,#000_0%,transparent_75%)] md:-top-8 md:-right-10 md:-left-10 dark:bg-[url(/marca/textura-escuro.svg)] dark:opacity-35"
      />
      <div className="relative">
        <Suspense
          fallback={
            <>
              <Cabecalho titulo="Painel">
                <BotaoNovo />
              </Cabecalho>
              <p className="text-sm text-cinza/60">Carregando...</p>
            </>
          }
        >
          <Painel />
        </Suspense>
      </div>
    </div>
  );
}
