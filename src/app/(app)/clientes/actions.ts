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
  const observacoes = String(form.get("observacoes") ?? "").trim();

  if (!nome) return { erro: "Informe o nome." };
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 13))
    return { erro: "WhatsApp inválido. Use DDD + número." };
  if (cnpj && cnpj.length !== 14) return { erro: "CNPJ deve ter 14 dígitos." };

  const dados = {
    nome,
    tipo,
    whatsapp: whatsapp || null,
    cnpj: cnpj || null,
    observacoes: observacoes || null,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("clientes").update(dados).eq("id", id)
    : await supabase.from("clientes").insert(dados);

  if (error) return { erro: "Não foi possível salvar. Tente de novo." };
  revalidatePath("/clientes");
  redirect("/clientes");
}

export async function excluirCliente(form: FormData): Promise<{ erro?: string }> {
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  const { error } = await supabase.from("clientes").delete().eq("id", id);
  // 23503 = o cliente ainda tem pedidos (a chave estrangeira não deixa apagar)
  if (error?.code === "23503") return { erro: "Este cliente tem pedidos. Exclua ou troque o cliente desses pedidos antes." };
  if (error) return { erro: "Não foi possível excluir. Tente de novo." };
  revalidatePath("/clientes");
  redirect("/clientes");
}
