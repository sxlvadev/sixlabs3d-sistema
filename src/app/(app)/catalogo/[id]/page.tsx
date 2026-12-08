import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { lerConfiguracoes, lerFilamentosResumo } from "@/lib/dados";
import { FormProduto } from "../FormProduto";
import { alternarAtivoProduto } from "../actions";
import { paraProduto } from "../tipos";

async function Carregar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data }, cfg, filamentos] = await Promise.all([
    supabase.from("produtos").select("*").eq("id", id).maybeSingle(),
    lerConfiguracoes(),
    lerFilamentosResumo(),
  ]);
  if (!data) notFound();
  const p = paraProduto(data);

  return (
    <div className="space-y-4">
      <FormProduto produto={p} params={cfg} filamentos={filamentos} />
      <form action={alternarAtivoProduto}>
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="ativo" value={String(p.ativo)} />
        <button className="text-sm text-cinza/70 hover:underline">
          {p.ativo ? "📦 Arquivar produto (sai do catálogo)" : "♻️ Reativar produto"}
        </button>
      </form>
    </div>
  );
}

export default function EditarProdutoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-xl font-bold">Editar produto</h1>
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Carregar params={params} />
      </Suspense>
    </div>
  );
}
