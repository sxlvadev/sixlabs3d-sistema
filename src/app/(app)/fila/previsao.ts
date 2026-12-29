import { diasEntre, somarDias } from "../pedidos/tipos";

export type PedidoFila = {
  id: string;
  status: string;
  data_entrega: string | null;
  numero: number;
  /** minutos de cada bandeja, na ordem dos itens */
  tempos: number[];
  /** bandejas já impressas */
  feitas: number;
};

/** O que está na impressora: `pedidoId` null = impressão que não é de pedido, mas ocupa a máquina */
export type AoVivo = { pedidoId: string | null; restanteMin: number };

/**
 * Ordem da fila: o que está na impressora, o que já está produzindo, depois a entrega mais próxima (sem data por último).
 * `minutos` = impressão que ainda falta: sem as bandejas feitas, e a que está na máquina conta só o que falta dela.
 * `pronto` = dia em que a impressão do pedido acaba, com a impressora trabalhando `horasDia` por dia a partir de hoje.
 * `inicio`/`fim` = minutos de impressora desde hoje (linha do tempo); `falta` = minutos além do que cabe até o fim do dia da entrega.
 */
export function preverFila<T extends PedidoFila>(pedidos: T[], horasDia: number, hoje: string, vivo: AoVivo | null = null) {
  const porDia = (horasDia > 0 ? horasDia : 12) * 60;
  const naMaquina = (p: T) => vivo !== null && p.id === vivo.pedidoId;
  const ordem = [...pedidos].sort(
    (a, b) =>
      Number(naMaquina(b)) - Number(naMaquina(a)) ||
      Number(b.status === "produzindo") - Number(a.status === "produzindo") ||
      (a.data_entrega ?? "9999").localeCompare(b.data_entrega ?? "9999") ||
      a.numero - b.numero,
  );
  let soma = vivo && vivo.pedidoId === null ? vivo.restanteMin : 0;
  return ordem.map((p) => {
    const somar = (de: number) => p.tempos.slice(de).reduce((s, t) => s + t, 0);
    const minutos = naMaquina(p) ? vivo!.restanteMin + somar(p.feitas + 1) : somar(p.feitas);
    const inicio = soma;
    soma += minutos;
    const pronto = somarDias(hoje, Math.max(0, Math.ceil(soma / porDia) - 1));
    const cabe = p.data_entrega ? Math.max(0, diasEntre(hoje, p.data_entrega) + 1) * porDia : Infinity;
    return { ...p, minutos, pronto, naoDaTempo: !!p.data_entrega && pronto > p.data_entrega, inicio, fim: soma, falta: Math.max(0, soma - cabe) };
  });
}

export type Impressao = { tarefa: string; pedido_id: string | null; resultado: string | null };

/**
 * De qual pedido é a impressão: o que o dono escolheu, o "#15" no nome do arquivo ou o único pedido produzindo.
 * undefined = não dá para saber; null = não é de pedido da fila. `palpite` = ninguém confirmou.
 */
export function pedidoDaImpressao(
  arquivo: string,
  escolha: Impressao | undefined,
  fila: Pick<PedidoFila, "id" | "numero" | "status">[],
): { pedidoId: string | null | undefined; palpite: boolean } {
  if (escolha) return { pedidoId: fila.some((p) => p.id === escolha.pedido_id) ? escolha.pedido_id : null, palpite: false };
  const numero = arquivo.match(/#(\d+)/)?.[1];
  const peloNome = numero && fila.find((p) => p.numero === Number(numero));
  if (peloNome) return { pedidoId: peloNome.id, palpite: false };
  const produzindo = fila.filter((p) => p.status === "produzindo");
  return { pedidoId: produzindo.length === 1 ? produzindo[0].id : undefined, palpite: true };
}
