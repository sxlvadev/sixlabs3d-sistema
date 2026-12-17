"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { gruposConfig, type Configuracoes } from "@/lib/configuracoes";
import { comErro, valoresDe, type EstadoForm } from "@/lib/formulario";

export type EstadoSalvar = EstadoForm;

export async function salvarConfiguracoes(
  _anterior: EstadoSalvar,
  form: FormData,
): Promise<EstadoSalvar> {
  const valores: Partial<Configuracoes> = {};
  const campos: Record<string, string> = {};

  // confere todos os campos de uma vez, para marcar cada um que estiver errado
  for (const campo of gruposConfig.flatMap((g) => g.campos)) {
    const bruto = String(form.get(campo.chave) ?? "").replace(",", ".").trim();
    const n = Number(bruto);
    if (bruto === "") campos[campo.chave] = "Preencha este valor.";
    else if (!Number.isFinite(n) || n < 0) campos[campo.chave] = "Use um número igual ou maior que zero.";
    else valores[campo.chave] = campo.inteiro ? Math.round(n) : n;
  }
  if (Object.keys(campos).length) return comErro(form, campos, "Corrija os campos marcados.");

  const supabase = await createClient();
  const { error } = await supabase
    .from("configuracoes")
    .update({ ...valores, updated_at: new Date().toISOString() })
    .eq("id", true);

  if (error) return { erro: "Não foi possível salvar. Tente de novo.", valores: valoresDe(form) };
  revalidatePath("/configuracoes");
  return { ok: true };
}
