"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { reais } from "@/lib/format";
import { diaDe, formatarData, hojeISO } from "../pedidos/tipos";

type Resposta = { erro?: string };
const centavos = (v: number) => Math.round(Number(v) * 100) / 100;
const LIMITE = 99999999;

/** Primeiro uso grava o ponto de partida; depois só corrige o valor (a data de início não muda) */
export async function salvarSaldoInicial(v: number): Promise<Resposta> {
  const valor = centavos(v);
  if (!Number.isFinite(valor) || Math.abs(valor) > LIMITE) return { erro: "Digite um valor válido." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("caixa").update({ valor }).eq("tipo", "inicial").select("id");
  if (error) return { erro: "Não foi possível salvar o saldo." };
  if (!data.length) {
    const { error: erroNovo } = await supabase.from("caixa").insert({ tipo: "inicial", valor, descricao: "Saldo inicial" });
    if (erroNovo) return { erro: "Não foi possível salvar o saldo." };
  }
  revalidatePath("/caixa");
  return {};
}

export async function lancar(l: { saida: boolean; valor: number; descricao: string; data: string }): Promise<Resposta> {
  const valor = centavos(l.valor);
  const descricao = String(l.descricao ?? "").trim().slice(0, 200);
  if (!(valor > 0 && valor <= LIMITE)) return { erro: "Digite um valor maior que zero." };
  if (!descricao) return { erro: "Escreva do que é o lançamento." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(l.data)) return { erro: "Escolha a data." };
  if (l.data > hojeISO()) return { erro: "A data não pode ser no futuro." };
  const supabase = await createClient();
  const { data: ini } = await supabase.from("caixa").select("created_at").eq("tipo", "inicial").maybeSingle();
  if (!ini) return { erro: "Informe primeiro o saldo inicial." };
  const inicio = diaDe(ini.created_at);
  if (l.data < inicio) return { erro: `O caixa começou em ${formatarData(inicio)}: o que veio antes já está no saldo inicial.` };
  const { error } = await supabase.from("caixa").insert({ tipo: "manual", valor: l.saida ? -valor : valor, descricao, data: l.data });
  if (error) return { erro: `Não foi possível lançar ${reais(valor)}.` };
  revalidatePath("/caixa");
  return {};
}

/** Exclui lançamento manual ou compra; o pagamento de pedido é excluído no pedido */
export async function excluirLancamento(id: string): Promise<Resposta> {
  const supabase = await createClient();
  const { error } = await supabase.from("caixa").delete().eq("id", id).neq("tipo", "inicial");
  if (error) return { erro: "Não foi possível excluir." };
  revalidatePath("/caixa");
  return {};
}
