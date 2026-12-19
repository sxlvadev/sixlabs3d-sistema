"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { clienteDoForm } from "../../pedidos/cliente";
import { hojeISO, somarDias } from "../../pedidos/tipos";
import { REGRAS, type Regra } from "./lembretes";

function atualizarTelas() {
  revalidatePath("/");
  revalidatePath("/clientes", "layout");
}

/** com erro, o que foi digitado volta para o formulário não se apagar */
export type EstadoLembrete = { erro?: string; titulo?: string; data?: string };

export async function criarLembrete(_anterior: EstadoLembrete, form: FormData): Promise<EstadoLembrete> {
  const titulo = String(form.get("titulo") ?? "").trim().slice(0, 200);
  const data = String(form.get("data") ?? "");
  const falha = (erro: string) => ({ erro, titulo, data });
  if (!titulo) return falha("Escreva o que é para lembrar.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || data < hojeISO()) return falha("Escolha uma data de hoje em diante.");
  if (!String(form.get("cliente_nome") ?? "").trim()) return falha("Informe o cliente.");

  const supabase = await createClient();
  const cliente = await clienteDoForm(supabase, form);
  if (cliente.erro) return falha(cliente.erro);
  const { error } = await supabase.from("lembretes").insert({ cliente_id: cliente.id, titulo, data });
  if (error) return falha("Não foi possível salvar o lembrete.");
  atualizarTelas();
  redirect("/clientes/lembretes");
}

/** Marca como feito ou adia (dias a partir de hoje). Nos automáticos, guarda isso pela chave da ocorrência. */
export async function resolverLembrete(chave: string, acao: "feito" | 1 | 3 | 7): Promise<{ erro?: string }> {
  if (acao !== "feito" && ![1, 3, 7].includes(acao)) return { erro: "Opção inválida." };
  const dados = acao === "feito" ? { feito_em: new Date().toISOString() } : { data: somarDias(hojeISO(), acao) };
  const supabase = await createClient();
  let ok = false;
  if (chave.startsWith("manual:")) {
    const { data, error } = await supabase.from("lembretes").update(dados).eq("id", chave.slice(7)).select("id");
    ok = !error && data.length > 0;
  } else if (/^(retomar|pronto|posvenda|sumido):[0-9a-f-]{36}(:\d{4}-\d{2}-\d{2})?$/.test(chave)) {
    const { error } = await supabase.from("lembretes").upsert({ chave, data: hojeISO(), ...dados }, { onConflict: "chave" });
    ok = !error;
  }
  if (!ok) return { erro: "Não foi possível atualizar o lembrete." };
  atualizarTelas();
  return {};
}

export async function mudarRegra(chave: Regra, ligada: boolean): Promise<{ erro?: string }> {
  if (!REGRAS.some((r) => r.chave === chave)) return { erro: "Regra inválida." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("configuracoes")
    .update({ [chave]: ligada === true })
    .eq("id", true);
  if (error) return { erro: "Não foi possível salvar." };
  atualizarTelas();
  return {};
}
