"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { soDigitos } from "@/lib/format";
import { comErro, valoresDe, type EstadoForm } from "@/lib/formulario";

export type EstadoCliente = EstadoForm;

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

  const campos: Record<string, string> = {};
  if (!nome) campos.nome = "Informe o nome.";
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 13)) campos.whatsapp = "Use DDD + número, ex.: (98) 98888-7777.";
  if (cnpj && cnpj.length !== 14) campos.cnpj = `O CNPJ tem 14 dígitos (você digitou ${cnpj.length}).`;
  if (Object.keys(campos).length) return comErro(form, campos);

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

  if (error) return { erro: "Não foi possível salvar. Tente de novo.", valores: valoresDe(form) };
  revalidatePath("/clientes");
  redirect("/clientes");
}

export async function excluirCliente(form: FormData) {
  const id = String(form.get("id") ?? "");
  const supabase = await createClient();
  await supabase.from("clientes").delete().eq("id", id);
  revalidatePath("/clientes");
  redirect("/clientes");
}
