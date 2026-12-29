import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { AjusteEstoque } from "../AjusteEstoque";
import { FormFilamento } from "../FormFilamento";
import { alternarAtivo } from "../actions";
import { paraFilamento } from "../tipos";

async function Carregar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, { data: movs }] = await Promise.all([
    supabase.from("filamentos").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("movimentacoes_filamento")
      .select("id, gramas, motivo, created_at")
      .eq("filamento_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  if (!data) notFound();
  const f = paraFilamento(data);

  return (
    <div className="space-y-4">
      <FormFilamento filamento={f} />
      <AjusteEstoque id={f.id} precoKg={f.preco_kg} />

      <section className="rounded-lg bg-superficie p-4 md:p-6 border border-linha">
        <h2 className="mb-2 font-semibold">Histórico</h2>
        {(movs ?? []).length === 0 ? (
          <p className="text-sm text-cinza/60">Sem movimentações.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 text-sm">
            {movs!.map((m) => {
              const g = Number(m.gramas);
              return (
                <li key={m.id} className="flex items-center justify-between py-2">
                  <span>
                    {m.motivo}
                    <span className="block text-xs text-cinza/50">
                      {new Date(m.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Fortaleza" })}
                    </span>
                  </span>
                  <span className={`font-semibold ${g >= 0 ? "text-green-700" : "text-red-600"}`}>
                    {g >= 0 ? "+" : ""}
                    {Math.round(g)} g
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <form action={alternarAtivo}>
        <input type="hidden" name="id" value={f.id} />
        <input type="hidden" name="ativo" value={String(f.ativo)} />
        <button className="text-sm text-cinza/70 hover:underline">
          {f.ativo ? "Arquivar rolo (acabou / não uso mais)" : "Reativar rolo"}
        </button>
      </form>
    </div>
  );
}

export default function EditarFilamentoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-4 text-xl font-bold">Filamento</h1>
      <Suspense fallback={<p className="carregando text-sm text-cinza/60">Carregando...</p>}>
        <Carregar params={params} />
      </Suspense>
    </div>
  );
}
