"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { clienteDoForm } from "./cliente";
import { CANAIS, STATUS, linkSeguro, type ItemPedido } from "./tipos";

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
  const linkRuim = itens.find((i) => i.link_modelo?.trim() && !linkSeguro(i.link_modelo));
  if (linkRuim) return { erro: `O link do modelo de "${linkRuim.descricao.trim()}" não é um endereço válido.` };
  if (!STATUS.some((s) => s.valor === status) || !CANAIS.some((c) => c.valor === canal))
    return { erro: "Status ou canal inválido." };

  const supabase = await createClient();

  const cliente = await clienteDoForm(supabase, form);
  if (cliente.erro) return { erro: cliente.erro };

  const { data: id, error } = await supabase.rpc("salvar_pedido", {
    p_pedido: {
      id: String(form.get("id") ?? ""),
      cliente_id: cliente.id,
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
      preco_manual: i.preco_manual !== false,
      peso_g: i.peso_g,
      tempo_min: i.tempo_min,
      tempo_acabamento_min: i.tempo_acabamento_min,
      pecas_por_bandeja: Math.max(1, Math.round(Number(i.pecas_por_bandeja) || 1)),
      filamento_id: i.filamento_id,
      cores: (i.cores ?? []).filter((c) => c.filamento_id && c.peso_g > 0),
      purga_g: Math.max(0, Number(i.purga_g) || 0),
      variacoes: (i.variacoes ?? []).filter((v) => v.filamento_id && v.quantidade > 0),
      foto_url: linkSeguro(i.foto_url),
      link_modelo: linkSeguro(i.link_modelo),
      custo_unitario: i.custo_unitario,
    })),
  });
  if (error || !id) return { erro: "Não foi possível salvar o pedido." };

  // aplica as regras de status (data de entrega real e baixa de filamento se já está pronto)
  await supabase.rpc("mudar_status_pedido", { p_pedido: id, p_status: status });

  revalidatePath("/pedidos");
  revalidatePath("/clientes", "layout");
  revalidatePath("/kanban");
  revalidatePath("/fila");
  revalidatePath("/filamentos");
  revalidatePath("/");
  redirect("/pedidos");
}

export async function apagarPedido(id: string): Promise<{ erro?: string }> {
  const supabase = await createClient();
  // devolve ao estoque o filamento que o pedido já tinha baixado e apaga
  const { error } = await supabase.rpc("excluir_pedido", { p_pedido: id });
  if (error) return { erro: "Não foi possível apagar o pedido." };
  revalidatePath("/pedidos");
  revalidatePath("/clientes", "layout");
  revalidatePath("/kanban");
  revalidatePath("/fila");
  revalidatePath("/filamentos");
  revalidatePath("/");
  return {};
}

export async function excluirPedido(form: FormData): Promise<{ erro?: string }> {
  const r = await apagarPedido(String(form.get("id") ?? ""));
  if (r.erro) return r;
  redirect("/pedidos");
}
