"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { gruposConfig, type Configuracoes } from "@/lib/configuracoes";

export type EstadoSalvar = { ok?: boolean; erro?: string };

export async function salvarConfiguracoes(
  _anterior: EstadoSalvar,
  form: FormData,
): Promise<EstadoSalvar> {
  const valores: Partial<Configuracoes> = {};

  for (const campo of gruposConfig.flatMap((g) => g.campos)) {
    const bruto = String(form.get(campo.chave) ?? "").replace(",", ".");
    const n = Number(bruto);
    if (bruto === "" || !Number.isFinite(n) || n < 0) {
      return { erro: `Valor inválido em "${campo.rotulo}".` };
    }
    valores[campo.chave] = campo.inteiro ? Math.round(n) : n;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("configuracoes")
    .update({ ...valores, updated_at: new Date().toISOString() })
    .eq("id", true);

  if (error) return { erro: "Não foi possível salvar. Tente de novo." };
  revalidatePath("/configuracoes");
  return { ok: true };
}
