import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { reais } from "@/lib/format";
import { BotaoNovo, Cabecalho } from "@/components/Cabecalho";
import { hojeISO } from "../pedidos/tipos";
import { BarraEstoque } from "./BarraEstoque";
import { paraFilamento, type Filamento } from "./tipos";

const kg = (g: number) => `${(g / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`;

async function Carregar() {
  const supabase = await createClient();
  const mes = hojeISO().slice(0, 7);
  const [{ data, error }, { data: cfg }, { data: saidas }] = await Promise.all([
    supabase.from("filamentos").select("*").order("material").order("cor"),
    supabase.from("configuracoes").select("estoque_minimo_g").eq("id", true).single(),
    // Fortaleza não tem horário de verão: o mês começa às 00:00 -03:00
    supabase.from("movimentacoes_filamento").select("gramas").lt("gramas", 0).gte("created_at", `${mes}-01T00:00:00-03:00`),
  ]);
  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar filamentos.</p>;

  const minimo = Number(cfg?.estoque_minimo_g ?? 200);
  const todos = (data ?? []).map(paraFilamento);
  const ativos = todos.filter((f) => f.ativo);
  const inativos = todos.filter((f) => !f.ativo);
  const acabando = ativos.filter((f) => f.gramas_restantes < minimo);
  const totalG = ativos.reduce((s, f) => s + f.gramas_restantes, 0);
  const valorEstoque = ativos.reduce((s, f) => s + (f.gramas_restantes / 1000) * f.preco_kg, 0);
  const gastoMes = -(saidas ?? []).reduce((s, m) => s + Number(m.gramas), 0);
  const nomeMes = new Date(`${mes}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long" });

  const grupos = new Map<string, Filamento[]>();
  for (const f of ativos) grupos.set(f.material, [...(grupos.get(f.material) ?? []), f]);

  return (
    <>
      <Cabecalho titulo="Filamentos" resumo={`${ativos.length} ${ativos.length === 1 ? "rolo ativo" : "rolos ativos"} · Bambu Lab X2D`}>
        <BotaoNovo href="/filamentos/novo" rotulo="Novo rolo" />
      </Cabecalho>

      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Resumo titulo="Em estoque" valor={kg(totalG)} detalhe={`${ativos.length} ${ativos.length === 1 ? "rolo ativo" : "rolos ativos"}`} />
          <Resumo titulo="Valor parado" valor={reais(valorEstoque)} detalhe="pelo preço de compra" />
          <Resumo titulo="Gasto no mês" valor={kg(gastoMes)} detalhe={`baixas de ${nomeMes}`} />
          <Resumo titulo="Acabando" valor={String(acabando.length)} detalhe={`abaixo de ${minimo} g`} alerta={acabando.length > 0} />
        </section>

        {ativos.length === 0 && <p className="rounded-xl bg-superficie p-8 text-center text-sm text-cinza/60">Nenhum filamento cadastrado ainda.</p>}

        {[...grupos].map(([material, rolos]) => {
          const comPreco = rolos.filter((f) => f.preco_kg > 0);
          const media = comPreco.length ? comPreco.reduce((s, f) => s + f.preco_kg, 0) / comPreco.length : 0;
          return (
            <section key={material}>
              <h2 className="mt-2 mb-2.5 flex flex-wrap items-baseline gap-x-2.5 text-xs font-bold tracking-wider text-cinza/75 uppercase">
                {material}
                <span className="font-medium tracking-normal text-cinza/60 normal-case">
                  {rolos.length} {rolos.length === 1 ? "rolo" : "rolos"}
                  {media > 0 && ` · média ${reais(media)}/kg`}
                </span>
              </h2>
              <ul className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-4">
                {rolos.map((f) => (
                  <li key={f.id}>
                    <CardRolo f={f} minimo={minimo} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <div className="space-y-2 text-xs text-cinza/60">
          <p>O risco em cada barra marca o mínimo de {minimo} g.</p>
          {inativos.length > 0 && (
            <details>
              <summary className="cursor-pointer font-semibold text-roxo">Rolos arquivados ({inativos.length})</summary>
              <ul className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {inativos.map((f) => (
                  <li key={f.id}>
                    <CardRolo f={f} minimo={minimo} />
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </>
  );
}

function CardRolo({ f, minimo }: { f: Filamento; minimo: number }) {
  const baixo = f.ativo && f.gramas_restantes < minimo;
  const nota = !f.ativo ? "Arquivado" : baixo ? "Abaixo do mínimo: comprar" : f.gramas_restantes < minimo * 2 ? "Perto do mínimo" : "de 1.000 g";
  return (
    <Link href={`/filamentos/${f.id}`} className="block h-full rounded-lg bg-superficie p-3 hover:brightness-[1.04] md:p-3.5 dark:hover:brightness-110">
      <div className="flex items-center gap-2.5 md:gap-3">
        {/* carretel: a cor do rolo com o furo no meio */}
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full border border-zinc-300/60 md:size-11"
          style={{ background: f.cor_hex ?? "var(--color-zinc-100)" }}
          aria-hidden
        >
          <span className="size-3 rounded-full border border-zinc-300/60 bg-superficie md:size-3.5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold">{f.cor}</p>
          <p className="truncate text-xs text-cinza/60">{f.marca || f.material}</p>
        </div>
      </div>
      <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-x-2">
        <b className={`text-xl ${baixo ? "text-red-600" : ""}`}>{Math.round(f.gramas_restantes)} g</b>
        <span className="text-xs text-cinza/60">{reais(f.preco_kg)}/kg</span>
      </div>
      <div className="mt-1.5">
        <BarraEstoque gramas={f.gramas_restantes} minimo={minimo} />
      </div>
      <p className={`mt-1.5 text-[11px] ${baixo ? "font-bold text-red-600" : "text-cinza/60"}`}>{nota}</p>
    </Link>
  );
}

function Resumo({ titulo, valor, detalhe, alerta }: { titulo: string; valor: string; detalhe: string; alerta?: boolean }) {
  return (
    <div className="rounded-lg bg-superficie px-4 py-3.5">
      <p className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase">{titulo}</p>
      <p className={`mt-1 text-xl font-extrabold md:text-[22px] ${alerta ? "text-red-600" : ""}`}>{valor}</p>
      <p className="text-xs text-cinza/60">{detalhe}</p>
    </div>
  );
}

export default function FilamentosPage() {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Suspense
        fallback={
          <>
            <Cabecalho titulo="Filamentos" />
            <p className="carregando text-sm text-cinza/60">Carregando...</p>
          </>
        }
      >
        <Carregar />
      </Suspense>
    </div>
  );
}
