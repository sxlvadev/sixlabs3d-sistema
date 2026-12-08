import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { calcularCusto, precoEfetivo, precoKgPara } from "@/lib/custos";
import { lerConfiguracoes, lerFilamentosResumo } from "@/lib/dados";
import { ListaProdutos, type ItemCatalogo } from "./ListaProdutos";
import { paraProduto } from "./tipos";

async function Carregar() {
  const supabase = await createClient();
  const [{ data, error }, cfg, filamentos] = await Promise.all([
    supabase.from("produtos").select("*").order("nome"),
    lerConfiguracoes(),
    lerFilamentosResumo(),
  ]);
  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar o catálogo.</p>;

  const itens: ItemCatalogo[] = (data ?? []).map((r) => {
    const p = paraProduto(r);
    const { precoKg } = precoKgPara(p.material, p.filamento_id, filamentos);
    const c = calcularCusto(
      { peso_g: p.peso_medio_g, tempo_min: p.tempo_medio_min, tempo_acabamento_min: p.tempo_acabamento_min, preco_kg: precoKg },
      cfg,
    );
    return {
      id: p.id,
      nome: p.nome,
      foto_url: p.foto_url,
      categoria: p.categoria,
      material: p.material,
      peso_medio_g: p.peso_medio_g,
      tempo_medio_min: p.tempo_medio_min,
      custo: c.total,
      preco: precoEfetivo(p.preco_manual, c.precoEstimado),
      manual: p.preco_manual != null,
      ativo: p.ativo,
    };
  });

  return <ListaProdutos itens={itens} />;
}

export default function CatalogoPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Catálogo</h1>
        <Link href="/catalogo/novo" className="rounded-lg bg-roxo px-4 py-2 text-sm font-semibold text-white hover:bg-roxo-escuro">
          + Novo produto
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Carregar />
      </Suspense>
    </div>
  );
}
