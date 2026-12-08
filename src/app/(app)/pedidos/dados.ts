import { createClient } from "@/lib/supabase/server";
import { calcularCusto, precoEfetivo, precoKgPara } from "@/lib/custos";
import { lerConfiguracoes, lerFilamentosResumo } from "@/lib/dados";
import { paraProduto } from "../catalogo/tipos";
import type { ProdutoParaPedido } from "./FormPedido";

/** Tudo que o formulário de pedido precisa */
export async function dadosFormPedido() {
  const supabase = await createClient();
  const [{ data: clientes }, { data: produtos }, filamentos, params] = await Promise.all([
    supabase.from("clientes").select("id, nome").order("nome"),
    supabase.from("produtos").select("*").eq("ativo", true).order("nome"),
    lerFilamentosResumo(),
    lerConfiguracoes(),
  ]);

  const listaProdutos: ProdutoParaPedido[] = (produtos ?? []).map((r) => {
    const p = paraProduto(r);
    const { precoKg } = precoKgPara(p.material, p.filamento_id, filamentos);
    const c = calcularCusto(
      { peso_g: p.peso_medio_g, tempo_min: p.tempo_medio_min, tempo_acabamento_min: p.tempo_acabamento_min, preco_kg: precoKg },
      params,
    );
    return {
      id: p.id,
      nome: p.nome,
      material: p.material,
      filamento_id: p.filamento_id,
      peso_medio_g: p.peso_medio_g,
      tempo_medio_min: p.tempo_medio_min,
      tempo_acabamento_min: p.tempo_acabamento_min,
      preco: precoEfetivo(p.preco_manual, c.precoEstimado),
    };
  });

  return { clientes: clientes ?? [], produtos: listaProdutos, filamentos, params };
}
