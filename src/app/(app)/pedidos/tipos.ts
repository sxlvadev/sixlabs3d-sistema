import { Camera, Circle, MessageCircle, ShoppingBag } from "lucide-react";

export const STATUS = [
  { valor: "orcamento", rotulo: "Orçamento", cor: "bg-zinc-100 text-cinza" },
  { valor: "aprovado", rotulo: "Aprovado", cor: "bg-blue-100 text-blue-800" },
  { valor: "produzindo", rotulo: "Produzindo", cor: "bg-roxo-claro text-roxo" },
  { valor: "acabamento", rotulo: "Acabamento", cor: "bg-amber-100 text-amber-800" },
  { valor: "pronto", rotulo: "Pronto", cor: "bg-green-100 text-green-800" },
  { valor: "entregue", rotulo: "Entregue", cor: "bg-zinc-200 text-cinza/70" },
] as const;
export type Status = (typeof STATUS)[number]["valor"];

export const CANAIS = [
  { valor: "whatsapp", rotulo: "WhatsApp", icone: MessageCircle },
  { valor: "instagram", rotulo: "Instagram", icone: Camera },
  { valor: "shopee", rotulo: "Shopee", icone: ShoppingBag },
  { valor: "outro", rotulo: "Outro", icone: Circle },
] as const;
export type Canal = (typeof CANAIS)[number]["valor"];

export const infoStatus = (s: string) => STATUS.find((x) => x.valor === s) ?? STATUS[0];
export const infoCanal = (c: string) => CANAIS.find((x) => x.valor === c) ?? CANAIS[3];

/** Cor extra de uma peça (gramas por peça) */
export type CorExtra = { filamento_id: string | null; peso_g: number };

/** Peças iguais em cores diferentes: quantas de cada cor */
export type Variacao = { filamento_id: string | null; quantidade: number };

export type ItemPedido = {
  chave: string; // só para a lista na tela
  produto_id: string | null;
  descricao: string;
  quantidade: number;
  preco_unitario: number;
  peso_g: number;
  tempo_min: number;
  tempo_acabamento_min: number;
  filamento_id: string | null;
  /** cores extras; a principal (filamento_id) fica com peso_g - soma delas - purga */
  cores: CorExtra[];
  /** gramas de purga (troca de cor) por peça; já incluídas em peso_g */
  purga_g: number;
  /** se preenchido, cada cor tem a sua quantidade (soma = quantidade) e substitui filamento_id */
  variacoes: Variacao[];
  custo_unitario: number;
};

export type Pedido = {
  id: string;
  numero: number;
  cliente_id: string | null;
  status: Status;
  canal: Canal;
  data_entrega: string | null;
  observacoes: string | null;
  desconto: number;
  baixa_estoque_feita: boolean;
};

/** Data de hoje em São Luís (YYYY-MM-DD) */
export const hojeISO = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(new Date());

export const somarDias = (iso: string, dias: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
};

export const formatarData = (iso: string | null) =>
  iso ? new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) : "—";

/** timestamp -> YYYY-MM-DD no fuso de São Luís */
export const diaDe = (ts: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Fortaleza" }).format(new Date(ts));

/** dias corridos entre duas datas YYYY-MM-DD */
export const diasEntre = (de: string, ate: string) =>
  Math.round((Date.parse(ate + "T12:00:00Z") - Date.parse(de + "T12:00:00Z")) / 86400000);

/** "hoje", "ontem", "há 5 dias" */
export const haDias = (n: number) => (n <= 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`);

/** Atrasado = tem data, já passou e ainda não foi entregue */
export const estaAtrasado = (p: { data_entrega: string | null; status: string }, hoje: string) =>
  !!p.data_entrega && p.data_entrega < hoje && p.status !== "entregue";

export const totaisPedido = (itens: Pick<ItemPedido, "quantidade" | "preco_unitario" | "custo_unitario">[], desconto: number) => {
  const subtotal = itens.reduce((s, i) => s + i.quantidade * i.preco_unitario, 0);
  const custo = itens.reduce((s, i) => s + i.quantidade * i.custo_unitario, 0);
  const total = Math.max(0, subtotal - desconto);
  return { subtotal, custo, total, lucro: total - custo };
};
