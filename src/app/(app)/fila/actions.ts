"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Resposta = { erro?: string };

const atualizar = () => {
  revalidatePath("/fila");
  revalidatePath("/");
};

/** De qual pedido é a impressão atual (null = não é de pedido) */
export async function escolherPedido(tarefa: string, arquivo: string, pedidoId: string | null): Promise<Resposta> {
  const supabase = await createClient();
  const { error } = await supabase.from("impressoes").upsert({ tarefa, arquivo, pedido_id: pedidoId });
  if (error) return { erro: "Não foi possível salvar o pedido desta impressão." };
  atualizar();
  return {};
}

export async function conferirImpressao(tarefa: string, arquivo: string, pedidoId: string, certo: boolean): Promise<Resposta> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("conferir_impressao", { p_tarefa: tarefa, p_arquivo: arquivo, p_pedido: pedidoId, p_certo: certo });
  if (error) return { erro: "Não foi possível salvar." };
  atualizar();
  return {};
}

/** Correção à mão da contagem (bandeja que o sistema não viu) */
export async function ajustarBandejas(pedidoId: string, feitas: number): Promise<Resposta> {
  if (!Number.isInteger(feitas) || feitas < 0) return { erro: "Quantidade inválida." };
  const supabase = await createClient();
  const { error } = await supabase.from("pedidos").update({ bandejas_feitas: feitas }).eq("id", pedidoId);
  if (error) return { erro: "Não foi possível salvar." };
  atualizar();
  return {};
}
