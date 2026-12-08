"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type EstadoFilamento = { erro?: string };

const num = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(",", "."));

export async function salvarFilamento(
  _anterior: EstadoFilamento,
  form: FormData,
): Promise<EstadoFilamento> {
  const id = String(form.get("id") ?? "");
  const material = String(form.get("material") ?? "").trim();
  const cor = String(form.get("cor") ?? "").trim();
  const marca = String(form.get("marca") ?? "").trim();
  const cor_hex = String(form.get("cor_hex") ?? "").trim();
  const preco_kg = num(form.get("preco_kg"));
  const gramas = num(form.get("gramas_restantes"));

  if (!material || !cor) return { erro: "Informe material e cor." };
  if (!Number.isFinite(preco_kg) || preco_kg < 0) return { erro: "Preço por kg inválido." };
  if (!Number.isFinite(gramas) || gramas < 0) return { erro: "Gramas inválidas." };

  const supabase = await createClient();
  const dados = { material, cor, marca: marca || null, cor_hex: cor_hex || null, preco_kg };

  if (id) {
    // na edição, o estoque só muda pelo ajuste (para ficar no histórico)
    const { error } = await supabase.from("filamentos").update(dados).eq("id", id);
    if (error) return { erro: "Não foi possível salvar." };
  } else {
    const { data, error } = await supabase
      .from("filamentos")
      .insert({ ...dados, gramas_restantes: 0 })
      .select("id")
      .single();
    if (error || !data) return { erro: "Não foi possível salvar." };
    if (gramas > 0) {
      await supabase.rpc("ajustar_filamento", {
        p_filamento: data.id,
        p_gramas: gramas,
        p_motivo: "Cadastro inicial",
      });
    }
  }

  revalidatePath("/filamentos");
  redirect("/filamentos");
}

export type EstadoAjuste = { erro?: string; ok?: boolean };

export async function ajustarEstoque(
  _anterior: EstadoAjuste,
  form: FormData,
): Promise<EstadoAjuste> {
  const id = String(form.get("id") ?? "");
  const tipo = String(form.get("tipo") ?? "entrada");
  const gramas = num(form.get("gramas"));
  const motivo = String(form.get("motivo") ?? "").trim();

  if (!Number.isFinite(gramas) || gramas <= 0) return { erro: "Informe as gramas." };

  const sinal = tipo === "saida" ? -1 : 1;
  const supabase = await createClient();
  const { error } = await supabase.rpc("ajustar_filamento", {
    p_filamento: id,
    p_gramas: sinal * gramas,
    p_motivo: motivo || (sinal > 0 ? "Entrada manual" : "Saída manual"),
  });
  if (error) return { erro: "Não foi possível ajustar." };

  revalidatePath("/filamentos");
  revalidatePath(`/filamentos/${id}`);
  return { ok: true };
}

export async function alternarAtivo(form: FormData) {
  const id = String(form.get("id") ?? "");
  const ativo = form.get("ativo") === "true";
  const supabase = await createClient();
  await supabase.from("filamentos").update({ ativo: !ativo }).eq("id", id);
  revalidatePath("/filamentos");
  redirect("/filamentos");
}
