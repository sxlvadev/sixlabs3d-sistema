import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { lerConfiguracoes } from "@/lib/dados";
import { reais } from "@/lib/format";
import { estaAtrasado, formatarData, hojeISO, infoStatus, somarDias, totaisPedido } from "./pedidos/tipos";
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
  desconto: number;
  clientes: { nome: string } | null;
  pedido_itens: { quantidade: number; preco_unitario: number; custo_unitario: number }[];
};

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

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

  const abertos = lista.filter((p) => p.status !== "entregue" && p.status !== "orcamento");
  const emAndamento = abertos.reduce((s, p) => s + p.totais.total, 0);
  const atrasados = lista.filter((p) => estaAtrasado(p, hoje)).sort(porData);
  const semana = lista
    .filter((p) => p.status !== "entregue" && p.status !== "orcamento" && p.data_entrega && p.data_entrega >= hoje && p.data_entrega <= fimSemana)
    .sort(porData);
  const orcamentos = lista.filter((p) => p.status === "orcamento").length;

  // inclui entregues de qualquer mês: dívida não some quando o mês vira
  const faltas = pagos ? lista.map((p) => aReceber({ status: p.status, total: p.totais.total }, pagos.get(p.id) ?? 0)).filter((v) => v > 0) : [];
  const foraDoPrazo = fila.filter((p) => p.naoDaTempo).length;

  const minimo = Number(config.estoque_minimo_g) || 200;
  const baixos = (filamentos ?? []).filter((f) => Number(f.gramas_restantes) < minimo);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-linha bg-linha gap-px md:grid-cols-3">
        <Numero titulo={`Faturamento de ${MESES[Number(hoje.slice(5, 7)) - 1]}`} valor={reais(faturamento)} detalhe={`${doMes.length} entregue(s)`} destaque href="/relatorio" />
        <Numero titulo="Lucro do mês" valor={reais(lucro)} detalhe={faturamento > 0 ? `${Math.round((lucro / faturamento) * 100)}% do faturado` : "—"} />
        <Numero titulo="Em andamento" valor={reais(emAndamento)} detalhe={`${abertos.length} pedido(s) aprovados`} />
        <Numero titulo="A receber" valor={pagos ? reais(faltas.reduce((s, v) => s + v, 0)) : "—"} detalhe={`${faltas.length} pedido(s)`} href="/pedidos?filtro=areceber" />
        <Numero
          titulo="Fila de impressão"
          valor={formatarTempo(fila.reduce((s, p) => s + p.minutos, 0))}
          detalhe={!fila.length ? "nada na fila" : foraDoPrazo ? `${foraDoPrazo} fora do prazo` : `até ${formatarData(fila[fila.length - 1].pronto)}`}
          href="/fila"
        />
        <Numero titulo="Orçamentos abertos" valor={String(orcamentos)} detalhe="aguardando resposta" href="/pedidos" />
      </div>

      <CardImpressora />

      <Bloco titulo="Atrasados" vazio="Nenhum pedido atrasado." alerta={atrasados.length > 0}>
        {atrasados.map((p) => (
          <LinhaPedido key={p.id} p={p} vermelho />
        ))}
      </Bloco>

      <Bloco titulo="Entregas nos próximos 7 dias" vazio="Nada para entregar esta semana.">
        {semana.map((p) => (
          <LinhaPedido key={p.id} p={p} />
        ))}
      </Bloco>

      <Bloco titulo="Filamento acabando" vazio={`Todos os rolos acima de ${minimo} g.`} alerta={baixos.length > 0}>
        {baixos.map((f) => (
          <Link key={f.id} href={`/filamentos/${f.id}`} className="flex justify-between px-3 py-2 text-sm hover:bg-zinc-50">
            <span>{nomeFilamento(f)}</span>
            <b className="text-red-600">{Math.round(Number(f.gramas_restantes))} g</b>
          </Link>
        ))}
      </Bloco>
    </div>
  );
}

const porData = (a: { data_entrega: string | null }, b: { data_entrega: string | null }) =>
  (a.data_entrega ?? "").localeCompare(b.data_entrega ?? "");

/** timestamp → YYYY-MM-DD no fuso de São Luís */
const hojeDe = (ts: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(new Date(ts));

function Numero({ titulo, valor, detalhe, destaque, href }: { titulo: string; valor: string; detalhe: string; destaque?: boolean; href?: string }) {
  const conteudo = (
    <div className="h-full bg-superficie p-3 md:p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-cinza/55">{titulo}</p>
      <p className={`mt-1 text-xl font-bold md:text-2xl ${destaque ? "text-roxo" : "text-cinza"}`}>{valor}</p>
      <p className="text-[11px] text-cinza/50">{detalhe}</p>
    </div>
  );
  return href ? <Link href={href} className="block transition-colors hover:[&>div]:bg-zinc-50">{conteudo}</Link> : conteudo;
}

function Bloco({ titulo, vazio, alerta, children }: { titulo: string; vazio: string; alerta?: boolean; children: React.ReactNode[] }) {
  return (
    <section className={`overflow-hidden rounded-lg border bg-superficie ${alerta ? "border-red-200" : "border-linha"}`}>
      <h2 className={`flex items-center justify-between border-b px-3 py-2 text-xs font-bold uppercase tracking-wide ${alerta ? "border-red-100 bg-red-50 text-red-700" : "border-linha text-cinza/70"}`}>
        {titulo}
        {children.length > 0 && <span>{children.length}</span>}
      </h2>
      {children.length ? <div className="divide-y divide-zinc-100">{children}</div> : <p className="px-3 py-3 text-sm text-cinza/50">{vazio}</p>}
    </section>
  );
}

function LinhaPedido({ p, vermelho }: { p: Linha & { totais: { total: number } }; vermelho?: boolean }) {
  const st = infoStatus(p.status);
  return (
    <Link href={`/pedidos/${p.id}`} className="flex items-center gap-2 px-3 py-2 text-sm hover:bg-zinc-50">
      <span className="text-xs font-bold text-cinza/50">#{p.numero}</span>
      <span className="min-w-0 flex-1 truncate">{p.clientes?.nome ?? "Sem cliente"}</span>
      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cor}`}>{st.rotulo}</span>
      <span className={`w-12 text-right text-xs ${vermelho ? "font-bold text-red-600" : "text-cinza/60"}`}>{formatarData(p.data_entrega)}</span>
      <b className="w-20 text-right text-xs">{reais(p.totais.total)}</b>
    </Link>
  );
}

export default function Inicio() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Painel</h1>
        <Link href="/pedidos/novo" className="rounded-lg bg-roxo px-4 py-2 text-sm font-semibold text-white hover:bg-roxo-escuro">
          + Pedido
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Painel />
      </Suspense>
    </div>
  );
}
