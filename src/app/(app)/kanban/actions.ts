"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { STATUS } from "../pedidos/tipos";

export async function moverPedido(id: string, status: string): Promise<{ erro?: string }> {
  if (!STATUS.some((s) => s.valor === status)) return { erro: "Status inválido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("mudar_status_pedido", { p_pedido: id, p_status: status });
  if (error) return { erro: "Não foi possível mover o pedido." };
  revalidatePath("/");
  revalidatePath("/fila");
  revalidatePath("/clientes", "layout");
  revalidatePath("/kanban");
  revalidatePath("/pedidos");
  revalidatePath("/filamentos");
  return {};
}
