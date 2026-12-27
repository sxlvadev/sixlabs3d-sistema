export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "2026-12" + n meses */
export function somarMeses(mes: string, n: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const rotuloMes = (mes: string, longo = false) => {
  const i = Number(mes.slice(5, 7)) - 1;
  return longo ? `${MESES_LONGOS[i]} de ${mes.slice(0, 4)}` : `${MESES[i]}/${mes.slice(2, 4)}`;
};

/** mês pedido na URL (?mes=2026-12), ou o atual se faltar, for inválido ou futuro */
export const mesValido = (pedido: string | undefined, atual: string) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(pedido ?? "") && pedido! <= atual ? pedido! : atual);
