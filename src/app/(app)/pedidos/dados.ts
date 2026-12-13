import { createClient } from "@/lib/supabase/server";
import { lerConfiguracoes, lerFilamentosResumo } from "@/lib/dados";

/** Tudo que o formulário de pedido precisa */
export async function dadosFormPedido() {
  const supabase = await createClient();
  const [{ data: clientes }, filamentos, params] = await Promise.all([
    supabase.from("clientes").select("id, nome").order("nome"),
    lerFilamentosResumo(),
    lerConfiguracoes(),
  ]);
  return { clientes: clientes ?? [], filamentos, params };
}
