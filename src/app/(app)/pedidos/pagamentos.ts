import type { createClient } from "@/lib/supabase/server";

export const FORMAS = [
  { valor: "pix", rotulo: "PIX" },
  { valor: "dinheiro", rotulo: "Dinheiro" },
  { valor: "cartao", rotulo: "Cartão" },
  { valor: "outro", rotulo: "Outro" },
] as const;
export type Forma = (typeof FORMAS)[number]["valor"];

export type Pagamento = { id: string; valor: number; forma: Forma; pago_em: string };

const centavos = (v: number) => Math.round(v * 100) / 100;

/** Quanto ainda falta receber (nunca negativo) */
export const faltaReceber = (total: number, pago: number) => Math.max(0, centavos(total - pago));

/** Orçamento ainda não é dívida; do "Aprovado" em diante, sim (inclusive já entregue) */
export const aReceber = (p: { status: string; total: number }, pago: number) =>
  p.status === "orcamento" ? 0 : faltaReceber(p.total, pago);

/** Total pago por pedido; null se a tabela ainda não existe (migração 0012) */
export async function lerPagos(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase.from("pagamentos").select("pedido_id, valor");
  if (error) return null;
  const pagos = new Map<string, number>();
  for (const p of data) pagos.set(p.pedido_id, centavos((pagos.get(p.pedido_id) ?? 0) + Number(p.valor)));
  return pagos;
}
