import { revalidatePath } from "next/cache";
import type { createClient } from "@/lib/supabase/server";
import { chaveNome } from "./tipos";

/** Cliente do `CampoCliente`: o nome escrito vale; se não é do cadastro, cadastra agora. Sem nome, id vazio. */
export async function clienteDoForm(supabase: Awaited<ReturnType<typeof createClient>>, form: FormData): Promise<{ id: string; erro?: string }> {
  const nome = String(form.get("cliente_nome") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!nome) return { id: "" };
  const escolhido = String(form.get("cliente_id") ?? "");
  if (escolhido) return { id: escolhido };
  const { data: todos } = await supabase.from("clientes").select("id, nome");
  const igual = (todos ?? []).find((c) => chaveNome(c.nome) === chaveNome(nome));
  if (igual) return { id: igual.id };
  const { data: novo, error } = await supabase.from("clientes").insert({ nome, tipo: "PF" }).select("id").single();
  if (error || !novo) return { id: "", erro: `Não foi possível cadastrar o cliente "${nome}".` };
  revalidatePath("/clientes", "layout");
  return { id: novo.id };
}
