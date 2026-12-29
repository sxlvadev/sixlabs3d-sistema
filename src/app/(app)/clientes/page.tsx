import Link from "next/link";
import { Suspense } from "react";
import { BotaoNovo, Cabecalho } from "@/components/Cabecalho";
import { createClient } from "@/lib/supabase/server";
import { reais } from "@/lib/format";
import { hojeISO } from "../pedidos/tipos";
import { Abas } from "./Abas";
import { QuadroFunil } from "./QuadroFunil";
import { lerLembretes } from "./lembretes/dados";
import { paraHoje } from "./lembretes/lembretes";
import { montarFunil, type ClienteFunil, type PedidoFunil } from "./funil";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

async function Carregar() {
  const supabase = await createClient();
  const [{ data: clientes, error }, { data: pedidos, error: erroPedidos }, lembretes] = await Promise.all([
    supabase.from("clientes").select("id, nome, whatsapp, email, tipo, observacoes, created_at"),
    supabase
      .from("pedidos")
      .select(
        "id, numero, cliente_id, status, canal, desconto, created_at, contato_em, negociando, perdido_em, motivo_perda, aprovado_em, pedido_itens(descricao, quantidade, preco_unitario, custo_unitario, ordem)",
      ),
    lerLembretes(),
  ]);
  if (error || erroPedidos) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar o funil.</p>;

  const hoje = hojeISO();
  const mes = new Date(hoje + "T12:00:00Z").toLocaleDateString("pt-BR", { timeZone: "UTC", month: "long" });
  const f = montarFunil((clientes ?? []) as ClienteFunil[], (pedidos ?? []) as unknown as PedidoFunil[], hoje, lembretes?.lista);
  const agora = paraHoje(lembretes?.lista ?? []);
  const atrasados = agora.filter((l) => l.grupo === "atrasado").length;

  return (
    <>
      <Cabecalho titulo="Clientes" resumo={`${plural(clientes!.length, "cliente", "clientes")} · ${plural(f.abertos.qtd, "negociação aberta", "negociações abertas")}`}>
        <BotaoNovo href="/clientes/novo" rotulo="Novo contato" />
      </Cabecalho>
      <Abas atual="/clientes" />
      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Numero titulo="Em negociação" valor={reais(f.abertos.soma)} detalhe={plural(f.abertos.qtd, "orçamento aberto", "orçamentos abertos")} />
          <Numero
            titulo="Fechados no mês"
            valor={reais(f.fechados.soma)}
            detalhe={f.fechados.conversao == null ? "nenhum ainda" : `${f.fechados.qtd} de ${f.fechados.decididos} · ${f.fechados.conversao}% de conversão`}
          />
          <Numero
            titulo="Lembretes hoje"
            valor={lembretes ? String(agora.length) : "—"}
            detalhe={!agora.length ? "nada para hoje" : atrasados ? plural(atrasados, "atrasado", "atrasados") : agora[0].titulo}
            destaque={agora.length > 0}
            href="/clientes/lembretes"
          />
          <Numero titulo="Sumidos" valor={plural(f.sumidos, "cliente", "clientes")} detalhe="sem pedido há mais de 60 dias" />
        </section>
        <QuadroFunil colunas={f.colunas} />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-superficie px-[18px] py-3.5 text-[13px]">
          <p className="text-cinza/75">
            <b className="text-cinza">{f.perdidos.qtd ? plural(f.perdidos.qtd, "perdido", "perdidos") : "Nenhum perdido"} em {mes}</b>
            {f.perdidos.qtd > 0 && ` · ${f.perdidos.motivos.map((m) => `${m.rotulo.toLowerCase()} (${m.n})`).join(", ")}`}
          </p>
          <Link href="/pedidos?filtro=perdidos" className="font-bold text-roxo">
            Ver perdidos
          </Link>
        </div>
      </div>
    </>
  );
}

function Numero({ titulo, valor, detalhe, destaque, href }: { titulo: string; valor: string; detalhe: string; destaque?: boolean; href?: string }) {
  const classe = `block min-w-0 rounded-lg px-4 py-3.5 ${destaque ? "bg-roxo text-white" : "bg-superficie"}`;
  const conteudo = (
    <>
      <p className="text-[11px] font-bold tracking-wider uppercase opacity-80">{titulo}</p>
      <p className="mt-1 text-xl font-extrabold tracking-tight md:text-[22px]">{valor}</p>
      <p className="text-xs opacity-75">{detalhe}</p>
    </>
  );
  return href ? (
    <Link href={href} className={`${classe} hover:brightness-[1.03]`}>
      {conteudo}
    </Link>
  ) : (
    <div className={classe}>{conteudo}</div>
  );
}

export default function ClientesPage() {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Suspense
        fallback={
          <>
            <Cabecalho titulo="Clientes" />
            <p className="carregando text-sm text-cinza/60">Carregando...</p>
          </>
        }
      >
        <Carregar />
      </Suspense>
    </div>
  );
}
