export type Email = { id: string; para: string; assunto: string; enviado_em: string; aberto_em: string | null; visto_em: string | null };
export const COLUNAS_EMAIL = "id, para, assunto, enviado_em, aberto_em, visto_em";

export const EMAIL_VALIDO = /^[^\s@,;:<>"]+@[^\s@,;:<>"]+\.[^\s@,;:<>"]+$/;

/** Com empresa a conversa é por e-mail: ele vira o botão principal, no lugar do WhatsApp */
export const prefereEmail = (c?: { tipo?: string | null; email?: string | null } | null) => c?.tipo === "PJ" && !!c.email;

/** "19/12 às 15:02" */
export const diaHora = (ts: string) =>
  new Date(ts).toLocaleString("pt-BR", { timeZone: "America/Fortaleza", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ");

export const situacaoEmail = (e: Email) =>
  e.visto_em ? `orçamento visto ${diaHora(e.visto_em)}` : e.aberto_em ? `aberto ${diaHora(e.aberto_em)}` : "sem aviso de abertura";
