import { Suspense } from "react";
import { BotaoNovo, Cabecalho } from "@/components/Cabecalho";
import { Abas } from "../Abas";
import { ItemLembrete } from "./ItemLembrete";
import { Mensagens } from "./Mensagens";
import { Regras } from "./Regras";
import { lerLembretes } from "./dados";

const GRUPOS = [
  { valor: "atrasado", rotulo: "Atrasado" },
  { valor: "hoje", rotulo: "Hoje" },
  { valor: "proximos", rotulo: "Próximos 7 dias" },
  { valor: "depois", rotulo: "Depois" },
] as const;

async function Carregar() {
  const dados = await lerLembretes();
  if (!dados) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar os lembretes.</p>;
  const grupos = GRUPOS.map((g) => ({ ...g, itens: dados.lista.filter((l) => l.grupo === g.valor) }));
  const [atrasado, hoje, proximos, depois] = grupos.map((g) => g.itens.length);
  return (
    <>
      <Cabecalho
        titulo="Lembretes"
        resumo={[atrasado > 0 && `${atrasado} ${atrasado === 1 ? "atrasado" : "atrasados"}`, `${hoje} para hoje`, `${proximos + depois} nos próximos dias`].filter(Boolean).join(" · ")}
      >
        <BotaoNovo href="/clientes/lembretes/novo" rotulo="Novo lembrete" />
      </Cabecalho>
      <Abas atual="/clientes/lembretes" />
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          {!dados.lista.length && <p className="rounded-xl bg-superficie px-4 py-8 text-center text-sm text-cinza/60">Nenhum lembrete. Tudo em dia.</p>}
          {grupos
            .filter((g) => g.itens.length)
            .map((g) => (
              <section key={g.valor} className={`rounded-xl px-4 pt-3.5 pb-1.5 ${g.valor === "atrasado" ? "bg-roxo-claro" : "bg-superficie"}`}>
                <h2 className={`text-[11px] font-bold tracking-wider uppercase ${g.valor === "atrasado" ? "text-roxo" : "text-cinza/75"}`}>
                  {g.rotulo} <span className="ml-1 text-cinza/60">{g.itens.length}</span>
                </h2>
                <ul>
                  {g.itens.map((l) => (
                    <ItemLembrete key={l.chave} l={l} />
                  ))}
                </ul>
              </section>
            ))}
        </div>
        <div className="min-w-0 space-y-3">
          <Mensagens />
          <Regras regras={dados.regras} />
        </div>
      </div>
    </>
  );
}

export default function LembretesPage() {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Suspense
        fallback={
          <>
            <Cabecalho titulo="Lembretes" />
            <p className="carregando text-sm text-cinza/60">Carregando...</p>
          </>
        }
      >
        <Carregar />
      </Suspense>
    </div>
  );
}
