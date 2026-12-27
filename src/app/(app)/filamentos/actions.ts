"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { valorDigitado } from "@/lib/format";
import { PAGOU } from "./tipos";

export type EstadoFilamento = { erro?: string };

const num = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(",", "."));

/** Entrada no estoque; se foi compra, lança junto no Caixa (na mesma transação) */
async function darEntrada(supabase: Awaited<ReturnType<typeof createClient>>, filamento: string, gramas: number, motivo: string, form: FormData) {
  if (form.get("pagou") === "nao")
    return (await supabase.rpc("ajustar_filamento", { p_filamento: filamento, p_gramas: gramas, p_motivo: motivo })).error;
  return (
    await supabase.rpc("comprar_filamento", {
      p_filamento: filamento,
      p_gramas: gramas,
      p_motivo: motivo,
      p_valor: valorDigitado(String(form.get("valor_pago") ?? "")),
      p_do_bolso: form.get("pagou") === "bolso",
    })
  ).error;
}

function erroCompra(form: FormData, gramas: number) {
  const pagou = form.get("pagou");
  if (!PAGOU.some((o) => o.valor === pagou)) return "Escolha quem pagou.";
  if (pagou === "nao") return null;
  if (!(gramas > 0)) return "Informe as gramas compradas.";
  const valor = valorDigitado(String(form.get("valor_pago") ?? ""));
  return valor >= 0.01 && valor < 1e8 ? null : "Informe o valor pago.";
}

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

  const erro = id ? null : erroCompra(form, gramas);
  if (erro) return { erro };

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
      const erroEntrada = await darEntrada(supabase, data.id, gramas, "Cadastro inicial", form);
      if (erroEntrada) {
        await supabase.from("filamentos").delete().eq("id", data.id); // não deixa rolo pela metade
        return { erro: "Não foi possível salvar." };
      }
    }
  }

  revalidatePath("/filamentos");
  revalidatePath("/caixa");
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

  const entrada = tipo !== "saida";
  const erro = entrada ? erroCompra(form, gramas) : null;
  if (erro) return { erro };
  const supabase = await createClient();
  const error = entrada
    ? await darEntrada(supabase, id, gramas, motivo || (form.get("pagou") === "nao" ? "Entrada manual" : "Compra"), form)
    : (await supabase.rpc("ajustar_filamento", { p_filamento: id, p_gramas: -gramas, p_motivo: motivo || "Saída manual" })).error;
  if (error) return { erro: "Não foi possível ajustar." };

  revalidatePath("/filamentos");
  revalidatePath(`/filamentos/${id}`);
  revalidatePath("/caixa");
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
