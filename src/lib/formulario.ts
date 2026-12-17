/**
 * Estado devolvido pelas Server Actions dos formulários.
 * - erro: aviso geral (no fim do formulário)
 * - campos: erro de cada campo, mostrado embaixo dele
 * - valores: o que foi digitado; o React limpa o formulário depois da action,
 *   então os campos usam isto como valor inicial para não perder o que o dono escreveu
 */
export type EstadoForm = {
  erro?: string;
  campos?: Record<string, string>;
  valores?: Record<string, string>;
  ok?: boolean;
};

/** Campos de texto do FormData (ignora arquivos) */
export const valoresDe = (form: FormData): Record<string, string> =>
  Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string") as [string, string][]);

/** Resposta de erro: um aviso geral + os campos com problema, devolvendo o que foi digitado */
export const comErro = (form: FormData, campos: Record<string, string>, erro?: string): EstadoForm => ({
  erro: erro ?? (Object.keys(campos).length > 1 ? "Corrija os campos marcados." : undefined),
  campos,
  valores: valoresDe(form),
});
