"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { valoresDe, type EstadoForm } from "@/lib/formulario";
import { CANAIS, STATUS, chaveNome, linkSeguro, type ItemPedido } from "./tipos";

export type EstadoPedido = EstadoForm;

export async function salvarPedido(
  _anterior: EstadoPedido,
  form: FormData,
): Promise<EstadoPedido> {
  // devolve o que foi digitado: o React limpa os campos do formulário depois da action
  const valores = valoresDe(form);
  delete valores.itens;
  const voltar = (erro: string): EstadoPedido => ({ erro, valores });

  let itens: ItemPedido[];
  try {
    itens = JSON.parse(String(form.get("itens") ?? "[]"));
  } catch {
    return voltar("Itens inválidos.");
  }

  const status = String(form.get("status") ?? "orcamento");
  const canal = String(form.get("canal") ?? "whatsapp");
  const desconto = Number(String(form.get("desconto") ?? "0").replace(",", ".")) || 0;

  if (itens.length === 0) return voltar("Adicione pelo menos um item.");
  if (itens.some((i) => !i.descricao?.trim() || !(i.quantidade > 0)))
    return voltar("Todo item precisa de descrição e quantidade.");
  const linkRuim = itens.find((i) => i.link_modelo?.trim() && !linkSeguro(i.link_modelo));
  if (linkRuim) return voltar(`O link do modelo de "${linkRuim.descricao.trim()}" não é um endereço válido.`);
  if (!STATUS.some((s) => s.valor === status) || !CANAIS.some((c) => c.valor === canal))
    return voltar("Status ou canal inválido.");

  const supabase = await createClient();

  // cliente: o nome escrito vale; se não é do cadastro, cadastra agora
  let clienteId = String(form.get("cliente_id") ?? "");
  const nome = String(form.get("cliente_nome") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!nome) clienteId = "";
  else if (!clienteId) {
    const { data: todos } = await supabase.from("clientes").select("id, nome");
    clienteId = (todos ?? []).find((c) => chaveNome(c.nome) === chaveNome(nome))?.id ?? "";
    if (!clienteId) {
      const { data: novo, error: erroCliente } = await supabase.from("clientes").insert({ nome, tipo: "PF" }).select("id").single();
      if (erroCliente || !novo) return voltar(`Não foi possível cadastrar o cliente "${nome}".`);
      clienteId = novo.id;
      revalidatePath("/clientes");
    }
  }

  const { data: id, error } = await supabase.rpc("salvar_pedido", {
    p_pedido: {
      id: String(form.get("id") ?? ""),
      cliente_id: clienteId,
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
      filamento_id: i.filamento_id,
      cores: (i.cores ?? []).filter((c) => c.filamento_id && c.peso_g > 0),
      purga_g: Math.max(0, Number(i.purga_g) || 0),
      variacoes: (i.variacoes ?? []).filter((v) => v.filamento_id && v.quantidade > 0),
      foto_url: linkSeguro(i.foto_url),
      link_modelo: linkSeguro(i.link_modelo),
      custo_unitario: i.custo_unitario,
    })),
  });
  if (error || !id) return voltar("Não foi possível salvar o pedido.");

  // aplica as regras de status (data de entrega real e baixa de filamento se já está pronto)
  await supabase.rpc("mudar_status_pedido", { p_pedido: id, p_status: status });

  revalidatePath("/pedidos");
  revalidatePath("/kanban");
  revalidatePath("/fila");
  revalidatePath("/filamentos");
  revalidatePath("/");
  redirect("/pedidos");
}

export async function excluirPedido(form: FormData) {
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  // devolve ao estoque o filamento que o pedido já tinha baixado e apaga
  const { error } = await supabase.rpc("excluir_pedido", { p_pedido: id });
  // migração 0010 ainda não rodada: apaga como antes
  if (error?.code === "PGRST202") await supabase.from("pedidos").delete().eq("id", id);
  revalidatePath("/pedidos");
  revalidatePath("/kanban");
  revalidatePath("/fila");
  revalidatePath("/filamentos");
  revalidatePath("/");
  redirect("/pedidos");
}
