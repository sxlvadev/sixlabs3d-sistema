import { createClient } from "@/lib/supabase/server";
import type { Configuracoes } from "@/lib/configuracoes";

const numeros = <T,>(r: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(r).map(([k, v]) => [k, typeof v === "string" && v !== "" && !isNaN(Number(v)) && k !== "id" ? Number(v) : v]),
  ) as T;

export async function lerConfiguracoes(): Promise<Configuracoes> {
  const supabase = await createClient();
  const { data } = await supabase.from("configuracoes").select("*").eq("id", true).single();
  return numeros<Configuracoes>(data ?? {});
}

export type FilamentoResumo = { id: string; material: string; cor: string; marca: string | null; preco_kg: number; ativo: boolean; gramas_restantes: number };

export async function lerFilamentosResumo(): Promise<FilamentoResumo[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("filamentos")
    .select("id, material, cor, marca, preco_kg, ativo, gramas_restantes")
    .order("material")
    .order("cor");
  return (data ?? []).map((f) => ({ ...f, preco_kg: Number(f.preco_kg), gramas_restantes: Number(f.gramas_restantes) }));
}
