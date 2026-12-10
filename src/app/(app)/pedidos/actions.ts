"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CANAIS, STATUS, type ItemPedido } from "./tipos";

export type EstadoPedido = { erro?: string };

export async function salvarPedido(
  _anterior: EstadoPedido,
  form: FormData,
): Promise<EstadoPedido> {
  let itens: ItemPedido[];
  try {
    itens = JSON.parse(String(form.get("itens") ?? "[]"));
  } catch {
    return { erro: "Itens inválidos." };
  }

  const status = String(form.get("status") ?? "orcamento");
  const canal = String(form.get("canal") ?? "whatsapp");
  const desconto = Number(String(form.get("desconto") ?? "0").replace(",", ".")) || 0;

  if (itens.length === 0) return { erro: "Adicione pelo menos um item." };
  if (itens.some((i) => !i.descricao?.trim() || !(i.quantidade > 0)))
    return { erro: "Todo item precisa de descrição e quantidade." };
  if (!STATUS.some((s) => s.valor === status) || !CANAIS.some((c) => c.valor === canal))
    return { erro: "Status ou canal inválido." };

  if (itens.some((i) => (i.variacoes ?? []).some((v) => v.quantidade > 0 && !v.filamento_id)))
    return { erro: "Escolha o rolo de cada variação de cor (senão o filamento delas não sai do estoque)." };

  const args = {
    p_pedido: {
      id: String(form.get("id") ?? ""),
      cliente_id: String(form.get("cliente_id") ?? ""),
      status,
      canal,
      data_entrega: String(form.get("data_entrega") ?? ""),
      observacoes: String(form.get("observacoes") ?? "").trim(),
      desconto,
    },
    p_itens: itens.map((i) => ({
      produto_id: i.produto_id,
      descricao: i.descricao.trim(),
      quantidade: i.quantidade,
      preco_unitario: i.preco_unitario,
      peso_g: i.peso_g,
      tempo_min: i.tempo_min,
      tempo_acabamento_min: i.tempo_acabamento_min,
      filamento_id: i.filamento_id,
      cores: (i.cores ?? []).filter((c) => c.filamento_id && c.peso_g > 0),
      purga_g: Math.max(0, Number(i.purga_g) || 0),
      variacoes: (i.variacoes ?? []).filter((v) => v.quantidade > 0),
      custo_unitario: i.custo_unitario,
    })),
  };

  const supabase = await createClient();
  // salva e aplica o status (data de entrega real e baixa de filamento) numa transação só
  let { data: id, error } = await supabase.rpc("salvar_pedido_completo", args);
  if (error?.code === "PGRST202") {
    // migração 0012 ainda não rodada: duas chamadas, como antes, mas checando as duas
    ({ data: id, error } = await supabase.rpc("salvar_pedido", args));
    if (!error && id) ({ error } = await supabase.rpc("mudar_status_pedido", { p_pedido: id, p_status: status }));
  }
  if (error || !id) return { erro: "Não foi possível salvar o pedido." };

  revalidatePath("/pedidos");
  revalidatePath("/kanban");
  revalidatePath("/filamentos");
  revalidatePath("/");
  redirect("/pedidos");
}

export async function excluirPedido(form: FormData): Promise<{ erro?: string }> {
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  // devolve ao estoque o filamento que o pedido já tinha baixado e apaga
  let { error } = await supabase.rpc("excluir_pedido", { p_pedido: id });
  // migração 0010 ainda não rodada: apaga como antes
  if (error?.code === "PGRST202") ({ error } = await supabase.from("pedidos").delete().eq("id", id));
  if (error) return { erro: "Não foi possível excluir o pedido. Tente de novo." };
  revalidatePath("/pedidos");
  revalidatePath("/kanban");
  revalidatePath("/filamentos");
  revalidatePath("/");
  redirect("/pedidos");
}
