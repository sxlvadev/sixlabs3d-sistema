"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIAS } from "./tipos";

export type EstadoProduto = { erro?: string };

const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(",", ".").trim();
  return s === "" ? NaN : Number(s);
};

export async function salvarProduto(
  _anterior: EstadoProduto,
  form: FormData,
): Promise<EstadoProduto> {
  const id = String(form.get("id") ?? "");
  const nome = String(form.get("nome") ?? "").trim();
  const categoria = String(form.get("categoria") ?? "");
  const material = String(form.get("material") ?? "").trim() || "PLA";
  const filamento_id = String(form.get("filamento_id") ?? "") || null;
  const peso = num(form.get("peso_medio_g"));
  const horas = num(form.get("tempo_h")) || 0;
  const minutos = num(form.get("tempo_m")) || 0;
  const acabamento = num(form.get("tempo_acabamento_min")) || 0;
  const precoManual = num(form.get("preco_manual"));

  if (!nome) return { erro: "Informe o nome." };
  if (!CATEGORIAS.some((c) => c.valor === categoria)) return { erro: "Escolha a categoria." };
  if (!Number.isFinite(peso) || peso < 0) return { erro: "Informe o peso em gramas." };

  const dados = {
    nome,
    descricao: String(form.get("descricao") ?? "").trim() || null,
    foto_url: String(form.get("foto_url") ?? "") || null,
    categoria,
    material,
    filamento_id,
    peso_medio_g: peso,
    tempo_medio_min: Math.round(horas * 60 + minutos),
    tempo_acabamento_min: Math.round(acabamento),
    preco_manual: Number.isFinite(precoManual) && precoManual >= 0 ? precoManual : null,
  };

  const supabase = await createClient();
  const { error } = id
    ? await supabase.from("produtos").update(dados).eq("id", id)
    : await supabase.from("produtos").insert(dados);
  if (error) return { erro: "Não foi possível salvar." };

  revalidatePath("/catalogo");
  redirect("/catalogo");
}

export async function alternarAtivoProduto(form: FormData) {
  const id = String(form.get("id") ?? "");
  const ativo = form.get("ativo") === "true";
  const supabase = await createClient();
  await supabase.from("produtos").update({ ativo: !ativo }).eq("id", id);
  revalidatePath("/catalogo");
  redirect("/catalogo");
}
