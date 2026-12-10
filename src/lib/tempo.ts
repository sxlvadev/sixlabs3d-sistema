/**
 * Lê um tempo digitado e devolve minutos (ou null se não deu para entender):
 *   "1,21" / "1.21" / "1:21" / "1h21" / "1h 21min" -> 81
 *   "0,31" / "31min" / "31m" / "31"                -> 31   (número sozinho = minutos)
 *   "2h"                                           -> 120
 */
export function lerTempo(texto: string): number | null {
  const t = texto.trim().toLowerCase().replace(/\s+/g, "");
  if (!t) return 0;
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(\d+)h(?:(\d{1,2})(?:m|min)?)?$/))) return horasMin(m[1], m[2] ?? "0");
  if ((m = t.match(/^(\d+)(?:m|min)$/))) return Number(m[1]);
  // h,mm: a parte depois da vírgula são minutos ("1,5" = 1h50, como no relógio)
  if ((m = t.match(/^(\d+)[,.:](\d{1,2})$/))) return horasMin(m[1], m[2].length === 1 ? m[2] + "0" : m[2]);
  if ((m = t.match(/^(\d+)$/))) return Number(m[1]);
  return null;
}

function horasMin(h: string, min: string) {
  const mm = Number(min);
  return mm < 60 ? Number(h) * 60 + mm : null;
}

/** 81 -> "1h21", 31 -> "31min", 0 -> "" */
export function escreverTempo(min: number) {
  if (!min) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}
