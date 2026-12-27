export const soDigitos = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");

/** 98987710974 -> (98) 98771-0974 */
export function formatarTelefone(d: string | null | undefined) {
  const n = soDigitos(d);
  if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
  if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
  return n;
}

/** Link do WhatsApp (assume Brasil se não tiver código do país) */
export function linkWhatsApp(d: string | null | undefined, texto?: string) {
  let n = soDigitos(d);
  if (!n) return null;
  if (n.length <= 11) n = "55" + n;
  return `https://wa.me/${n}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}

/** 65665472000109 -> 65.665.472/0001-09 */
export function formatarCnpj(d: string | null | undefined) {
  const n = soDigitos(d);
  if (n.length !== 14) return n;
  return `${n.slice(0, 2)}.${n.slice(2, 5)}.${n.slice(5, 8)}/${n.slice(8, 12)}-${n.slice(12)}`;
}

/** "Igreja do Amor" -> "IA" (pula palavras curtas) */
export const iniciais = (nome: string) => {
  const partes = nome.split(" ").filter((p) => p.length > 2);
  return (partes.length ? partes : [nome]).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
};

/** Valor em R$ digitado: aceita "1.234,50" e "1234.50" */
export const valorDigitado = (v: string) => Number(v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v);

export const reais = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
