import Link from "next/link";
import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { createClient } from "@/lib/supabase/server";
import { reais } from "@/lib/format";
import { BarraEstoque } from "./BarraEstoque";
import { nomeFilamento, paraFilamento } from "./tipos";

async function Carregar() {
  const supabase = await createClient();
  const [{ data, error }, { data: cfg }] = await Promise.all([
    supabase.from("filamentos").select("*").order("material").order("cor"),
    supabase.from("configuracoes").select("estoque_minimo_g").eq("id", true).single(),
  ]);
  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar filamentos.</p>;

  const minimo = Number(cfg?.estoque_minimo_g ?? 200);
  const todos = (data ?? []).map(paraFilamento);
  const ativos = todos.filter((f) => f.ativo);
  const inativos = todos.filter((f) => !f.ativo);
  const acabando = ativos.filter((f) => f.gramas_restantes < minimo);
  const totalG = ativos.reduce((s, f) => s + f.gramas_restantes, 0);
  const valorEstoque = ativos.reduce((s, f) => s + (f.gramas_restantes / 1000) * f.preco_kg, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <Resumo titulo="Em estoque" valor={`${(totalG / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg`} />
        <Resumo titulo="Valor" valor={reais(valorEstoque)} />
        <Resumo titulo="Acabando" valor={String(acabando.length)} alerta={acabando.length > 0} />
      </div>

      {acabando.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          <b>Estoque baixo</b> (abaixo de {minimo} g):{" "}
          {acabando.map((f) => nomeFilamento(f)).join(", ")}
        </div>
      )}

      {ativos.length === 0 && (
        <p className="rounded-lg bg-superficie p-8 text-center text-sm text-cinza/60 border border-linha">
          Nenhum filamento cadastrado ainda.
        </p>
      )}

      <ul className="grid gap-2 md:grid-cols-2">
        {ativos.map((f) => (
          <li key={f.id}>
            <Link href={`/filamentos/${f.id}`} className="block rounded-lg bg-superficie p-3 hover:ring-2 hover:ring-roxo/20 border border-linha">
              <div className="flex items-center gap-2">
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-zinc-300"
                  style={{ background: f.cor_hex ?? "#e4e4e7" }}
                />
                <p className="min-w-0 flex-1 truncate font-semibold">
                  {f.material} {f.cor}
                  {f.marca && <span className="font-normal text-cinza/60"> · {f.marca}</span>}
                </p>
                <span className={`text-sm font-bold ${f.gramas_restantes < minimo ? "text-red-600" : ""}`}>
                  {Math.round(f.gramas_restantes)} g
                </span>
              </div>
              <div className="mt-2">
                <BarraEstoque gramas={f.gramas_restantes} minimo={minimo} />
              </div>
              <p className="mt-1 text-xs text-cinza/60">{reais(f.preco_kg)}/kg</p>
            </Link>
          </li>
        ))}
      </ul>

      {inativos.length > 0 && (
        <details className="rounded-lg bg-superficie p-3 text-sm border border-linha">
          <summary className="cursor-pointer text-cinza/70">Rolos arquivados ({inativos.length})</summary>
          <ul className="mt-2 space-y-1">
            {inativos.map((f) => (
              <li key={f.id}>
                <Link href={`/filamentos/${f.id}`} className="text-roxo hover:underline">
                  {nomeFilamento(f)}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Resumo({ titulo, valor, alerta }: { titulo: string; valor: string; alerta?: boolean }) {
  return (
    <div className={`rounded-lg border p-3 ${alerta ? "border-red-200 bg-red-50 text-red-700" : "border-linha bg-superficie"}`}>
      <p className="text-xs text-cinza/60">{titulo}</p>
      <p className="text-lg font-bold">{valor}</p>
    </div>
  );
}

export default function FilamentosPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Filamentos</h1>
        <Link href="/filamentos/novo" className="rounded-lg bg-roxo px-4 py-2 text-sm font-semibold text-white hover:bg-roxo-escuro">
          + Novo rolo
        </Link>
      </div>
      <Suspense fallback={<Carregando />}>
        <Carregar />
      </Suspense>
    </div>
  );
}
