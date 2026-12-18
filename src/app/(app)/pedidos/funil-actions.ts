"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { MOTIVOS, type Motivo } from "./tipos";

export type MudancaOrcamento = "contato" | "negociando" | "enviado" | "reabrir" | Motivo;

/** Anota um contato, troca a etapa ou marca o orçamento como perdido (motivo). Só vale para orçamento. */
export async function mudarOrcamento(id: string, mudanca: MudancaOrcamento): Promise<{ erro?: string }> {
  const agora = new Date().toISOString();
  let dados: Record<string, string | boolean | null>;
  if (mudanca === "contato") dados = {};
  else if (mudanca === "negociando") dados = { negociando: true };
  else if (mudanca === "enviado") dados = { negociando: false };
  else if (mudanca === "reabrir") dados = { perdido_em: null, motivo_perda: null };
  else if (MOTIVOS.some((m) => m.valor === mudanca)) dados = { perdido_em: agora, motivo_perda: mudanca };
  else return { erro: "Mudança inválida." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pedidos")
    .update({ ...dados, contato_em: agora })
    .eq("id", id)
    .eq("status", "orcamento")
    .select("id");
  if (error || !data?.length) return { erro: "Não foi possível atualizar o orçamento." };
  for (const rota of ["/", "/clientes", "/clientes/lista", "/kanban", "/pedidos", `/pedidos/${id}`]) revalidatePath(rota);
  return {};
}
