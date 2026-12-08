// "Manter conectado": guarda a escolha num cookie próprio.
// Sem ele marcado, os cookies da sessão viram cookies de sessão do navegador
// (sem validade): somem quando o navegador fecha.
export const COOKIE_MANTER = "sl_manter";

/** Ausente = manter (comportamento padrão). */
export const querManter = (valor: string | undefined) => valor !== "0";

type Opcoes = { maxAge?: number; expires?: Date | number | string } & Record<string, unknown>;

export function ajustarValidade<T extends Opcoes>(options: T, manter: boolean): T {
  if (manter) return options;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { maxAge, expires, ...resto } = options;
  return resto as T;
}
