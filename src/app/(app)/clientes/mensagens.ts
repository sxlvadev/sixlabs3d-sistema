import { reais } from "@/lib/format";

/** Textos prontos do WhatsApp e do e-mail. {campo} vem do pedido; o trecho entre [ ] só entra se falta pagar. */
export const MODELOS = {
  enviar: { rotulo: "Enviar orçamento", texto: "Oi, {cliente}! Segue o orçamento: {itens} ({valor}). Qualquer dúvida ou ajuste, é só responder." },
  retomar: {
    rotulo: "Retomar orçamento",
    texto: "Oi, {cliente}! Tudo bem? Passando pra saber se deu pra olhar o orçamento: {itens} ({valor}). Se quiser ajustar tamanho, cor ou prazo, é só me falar.",
  },
  pronto: { rotulo: "Pedido pronto", texto: "Oi, {cliente}! Seu pedido {numero} ({itens}) está pronto. Pode retirar quando quiser.[ Falta {falta}, pode ser por PIX.]" },
  cobrar: { rotulo: "Cobrar restante", texto: "Oi, {cliente}! Passando pra acertar o pedido {numero} ({itens}). Falta {falta}. Pode ser por PIX: CNPJ 65.665.472/0001-09." },
  posvenda: { rotulo: "Pós-venda", texto: "Oi, {cliente}! Deu tudo certo com o pedido {numero} ({itens})? Se puder, me manda uma foto em uso. Ajuda muito a SixLabs3D!" },
  sumido: { rotulo: "Cliente sumido", texto: "Oi, {cliente}! Tudo bem? Faz um tempo que a gente não se fala. Se precisar de alguma peça em 3D, é só me chamar." },
  livre: { rotulo: "Só um oi", texto: "Oi, {cliente}! Tudo bem?" },
};
export type Modelo = keyof typeof MODELOS;

export const assuntoEmail = (p?: { numero: number; status: string } | null) =>
  p ? `${p.status === "orcamento" ? "Orçamento" : "Pedido"} #${p.numero} - SixLabs3D` : "SixLabs3D";

export function mensagem(modelo: Modelo, d: { cliente: string | null; numero?: number; itens?: string; valor?: number; falta?: number }) {
  const campos: Record<string, string> = {
    cliente: d.cliente ?? "",
    numero: `#${d.numero}`,
    itens: d.itens ?? "",
    valor: reais(d.valor ?? 0),
    falta: reais(d.falta ?? 0),
  };
  return MODELOS[modelo].texto
    .replace(/\[(.*)\]/, d.falta ? "$1" : "")
    .replace(", {cliente}", d.cliente ? ", {cliente}" : "")
    .replace(/\{(\w+)\}/g, (_, k) => campos[k]);
}
