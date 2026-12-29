import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { Cabecalho, TituloBloco } from "@/components/Cabecalho";
import { SeletorMes } from "@/components/SeletorMes";
import { createClient } from "@/lib/supabase/server";
import { reais } from "@/lib/format";
import { mesValido, somarMeses } from "@/lib/meses";
import { formatarData, hojeISO } from "../pedidos/tipos";
import { Excluir, NovoLancamento, SaldoInicial } from "./Formularios";

type Linha = { id: string; tipo: "inicial" | "manual" | "filamento" | "pagamento"; data: string; valor: number; descricao: string; do_bolso: boolean; pedido_id: string | null };

async function Conteudo({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const pedido = (await searchParams).mes;
  await io(); // "hoje" muda a cada requisição
  const hoje = hojeISO();
  const mes = mesValido(pedido, hoje.slice(0, 7));
  const supabase = await createClient();
  const [{ data, error }, { data: saldo, error: erroSaldo }, { data: inicial, error: erroInicial }] = await Promise.all([
    supabase
      .from("caixa_extrato")
      .select("id, tipo, data, valor, descricao, do_bolso, pedido_id")
      .gte("data", `${mes}-01`)
      .lt("data", `${somarMeses(mes, 1)}-01`)
      .order("data", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase.rpc("saldo_caixa"),
    supabase.from("caixa").select("valor").eq("tipo", "inicial").maybeSingle(),
  ]);
  if (error || erroSaldo || erroInicial)
    return (
      <>
        <Cabecalho titulo="Caixa" />
        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar o caixa.</p>
      </>
    );
  if (!inicial)
    return (
      <>
        <Cabecalho titulo="Caixa" resumo="O dinheiro da empresa" />
        <SaldoInicial />
      </>
    );

  const linhas = (data as Linha[]).map((l) => ({ ...l, valor: Number(l.valor) }));
  const soma = (serve: (l: Linha) => boolean) => linhas.filter(serve).reduce((s, l) => s + l.valor, 0);
  const mexe = (l: Linha) => !l.do_bolso && l.tipo !== "inicial";

  return (
    <>
      <Cabecalho titulo="Caixa" resumo="O dinheiro da empresa">
        <SeletorMes rota="/caixa" mes={mes} atual={hoje.slice(0, 7)} />
      </Cabecalho>
      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Numero titulo="Saldo hoje" valor={Number(saldo)} cor={Number(saldo) < 0 ? "text-red-600" : "text-roxo"} />
          <Numero titulo="Entradas no mês" valor={soma((l) => mexe(l) && l.valor > 0)} />
          <Numero titulo="Saídas no mês" valor={-soma((l) => mexe(l) && l.valor < 0)} />
          <Numero titulo="Do seu bolso" valor={-soma((l) => l.do_bolso)} />
        </section>
        <NovoLancamento hoje={hoje} />
        <section className="rounded-xl bg-superficie pb-2">
          <TituloBloco>Movimentações</TituloBloco>
          {!linhas.length && <p className="px-4 py-3 text-sm text-cinza/60">Nada neste mês.</p>}
          <ul className="text-sm">
            {linhas.map((l) => (
              <li key={l.id} className="flex min-h-14 items-center gap-3 px-4 py-1.5">
                <span className="w-11 shrink-0 text-xs text-cinza/60">{formatarData(l.data)}</span>
                <span className="min-w-0 flex-1 break-words">
                  {l.pedido_id ? (
                    <Link href={`/pedidos/${l.pedido_id}`} className="font-medium hover:underline">
                      {l.descricao}
                    </Link>
                  ) : (
                    <span className="font-medium">{l.descricao}</span>
                  )}
                  {l.do_bolso && <span className="block text-xs text-cinza/60">do seu bolso · não mexe no saldo</span>}
                </span>
                <b className={`whitespace-nowrap ${l.do_bolso ? "text-cinza/60" : l.valor < 0 ? "text-red-600" : "text-green-700"}`}>
                  {l.valor > 0 && l.tipo !== "inicial" && "+"}
                  {reais(l.valor)}
                </b>
                {l.tipo === "manual" || l.tipo === "filamento" ? <Excluir id={l.id} valor={l.valor} /> : <span className="w-10 shrink-0" />}
              </li>
            ))}
          </ul>
        </section>
        <SaldoInicial key={inicial.valor} atual={Number(inicial.valor)} />
      </div>
    </>
  );
}

function Numero({ titulo, valor, cor = "" }: { titulo: string; valor: number; cor?: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-superficie px-4 py-3.5">
      <p className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase">{titulo}</p>
      {/* + 0 evita "-R$ 0,00" */}
      <p className={`mt-1 truncate text-xl font-extrabold md:text-[22px] ${cor}`}>{reais(valor + 0)}</p>
    </div>
  );
}

export default function CaixaPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Suspense
        fallback={
          <>
            <Cabecalho titulo="Caixa" />
            <p className="carregando text-sm text-cinza/60">Carregando...</p>
          </>
        }
      >
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
