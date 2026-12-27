"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { FORMAS } from "../pagamentos";

function atualizarTelas(pedido: string) {
  for (const rota of ["/", "/pedidos", `/pedidos/${pedido}`, "/kanban", "/caixa"]) revalidatePath(rota);
  revalidatePath("/clientes", "layout");
}

export async function registrarPagamento(p: { pedido: string; valor: number; forma: string; pago_em: string }): Promise<{ erro?: string }> {
  const valor = Math.round(Number(p.valor) * 100) / 100;
  if (!(valor > 0)) return { erro: "Digite um valor maior que zero." };
  if (!FORMAS.some((f) => f.valor === p.forma)) return { erro: "Forma de pagamento inválida." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.pago_em)) return { erro: "Escolha a data do pagamento." };
  const supabase = await createClient();
  const { error } = await supabase.from("pagamentos").insert({ pedido_id: p.pedido, valor, forma: p.forma, pago_em: p.pago_em });
  if (error) return { erro: "Não foi possível registrar o pagamento." };
  atualizarTelas(p.pedido);
  return {};
}

export async function excluirPagamento(id: string, pedido: string): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("pagamentos").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir o pagamento." };
  atualizarTelas(pedido);
  return {};
}
