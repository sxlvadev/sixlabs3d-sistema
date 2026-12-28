"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { soDigitos } from "@/lib/format";

export type EstadoCliente = { erro?: string };

export async function salvarCliente(
  _anterior: EstadoCliente,
  form: FormData,
): Promise<EstadoCliente> {
  const id = String(form.get("id") ?? "");
  const nome = String(form.get("nome") ?? "").trim();
  const tipo = form.get("tipo") === "PJ" ? "PJ" : "PF";
  const whatsapp = soDigitos(String(form.get("whatsapp") ?? ""));
  const cnpj = tipo === "PJ" ? soDigitos(String(form.get("cnpj") ?? "")) : "";
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const observacoes = String(form.get("observacoes") ?? "").trim();

  if (!nome) return { erro: "Informe o nome." };
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 13))
    return { erro: "WhatsApp inválido. Use DDD + número." };
  if (cnpj && cnpj.length !== 14) return { erro: "CNPJ deve ter 14 dígitos." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { erro: "E-mail inválido." };

  const dados = {
    nome,
    tipo,
    whatsapp: whatsapp || null,
    cnpj: cnpj || null,
    email: email || null,
    observacoes: observacoes || null,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("clientes").update(dados).eq("id", id)
    : await supabase.from("clientes").insert(dados);

  if (error) return { erro: "Não foi possível salvar. Tente de novo." };
  revalidatePath("/clientes", "layout");
  redirect(id ? `/clientes/${id}` : "/clientes/lista");
}

export async function apagarCliente(id: string): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("clientes").delete().eq("id", id);
  // 23503: o banco não deixa apagar cliente que tem pedido
  if (error) return { erro: error.code === "23503" ? "Este cliente tem pedidos. Apague os pedidos dele antes." : "Não foi possível apagar o cliente." };
  revalidatePath("/clientes", "layout");
  return {};
}

export async function excluirCliente(form: FormData): Promise<{ erro?: string }> {
  const r = await apagarCliente(String(form.get("id") ?? ""));
  if (r.erro) return r;
  redirect("/clientes/lista");
}

export async function salvarNota(cliente: string, texto: string): Promise<{ erro?: string }> {
  const t = String(texto).trim().slice(0, 1000);
  if (!t) return { erro: "Escreva a nota." };
  const supabase = await createClient();
  const { error } = await supabase.from("notas_cliente").insert({ cliente_id: cliente, texto: t });
  if (error) return { erro: "Não foi possível salvar a nota." };
  revalidatePath(`/clientes/${cliente}`);
  return {};
}

export async function excluirNota(id: string, cliente: string): Promise<{ erro?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.from("notas_cliente").delete().eq("id", id);
  if (error) return { erro: "Não foi possível excluir a nota." };
  revalidatePath(`/clientes/${cliente}`);
  return {};
}
