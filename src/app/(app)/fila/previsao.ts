import { somarDias } from "../pedidos/tipos";

export type PedidoFila = { status: string; data_entrega: string | null; numero: number; minutos: number };

/**
 * Ordem da fila: o que já está produzindo, depois a entrega mais próxima (sem data por último).
 * `pronto` = dia em que a impressão do pedido acaba, com a impressora trabalhando `horasDia` por dia a partir de hoje.
 */
export function preverFila<T extends PedidoFila>(pedidos: T[], horasDia: number, hoje: string) {
  const porDia = (horasDia > 0 ? horasDia : 12) * 60;
  const ordem = [...pedidos].sort(
    (a, b) =>
      Number(b.status === "produzindo") - Number(a.status === "produzindo") ||
      (a.data_entrega ?? "9999").localeCompare(b.data_entrega ?? "9999") ||
      a.numero - b.numero,
  );
  let soma = 0;
  return ordem.map((p) => {
    soma += p.minutos;
    const pronto = somarDias(hoje, Math.max(0, Math.ceil(soma / porDia) - 1));
    return { ...p, pronto, naoDaTempo: !!p.data_entrega && pronto > p.data_entrega };
  });
}
