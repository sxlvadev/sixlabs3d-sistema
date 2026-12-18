import { Camera, Circle, MessageCircle, ShoppingBag } from "lucide-react";

export const STATUS = [
  // tons de roxo e cinza: quanto mais perto de entregar, mais forte
  { valor: "orcamento", rotulo: "Orçamento", cor: "bg-zinc-100 text-cinza/75" },
  { valor: "aprovado", rotulo: "Aprovado", cor: "bg-zinc-100 text-cinza" },
  { valor: "produzindo", rotulo: "Produzindo", cor: "bg-roxo-claro text-roxo" },
  { valor: "acabamento", rotulo: "Acabamento", cor: "bg-roxo-claro text-roxo" },
  { valor: "pronto", rotulo: "Pronto", cor: "bg-roxo text-white" },
  { valor: "entregue", rotulo: "Entregue", cor: "bg-transparent text-cinza/60" },
] as const;
export type Status = (typeof STATUS)[number]["valor"];

export const CANAIS = [
  { valor: "whatsapp", rotulo: "WhatsApp", icone: MessageCircle },
  { valor: "instagram", rotulo: "Instagram", icone: Camera },
  { valor: "shopee", rotulo: "Shopee", icone: ShoppingBag },
  { valor: "outro", rotulo: "Outro", icone: Circle },
] as const;
export type Canal = (typeof CANAIS)[number]["valor"];

/** Por que um orçamento foi perdido */
export const MOTIVOS = [
  { valor: "preco", rotulo: "Preço" },
  { valor: "prazo", rotulo: "Prazo" },
  { valor: "sumiu", rotulo: "Sumiu" },
  { valor: "outro", rotulo: "Outro" },
] as const;
export type Motivo = (typeof MOTIVOS)[number]["valor"];

export const infoStatus = (s: string) => STATUS.find((x) => x.valor === s) ?? STATUS[0];
export const infoCanal = (c: string) => CANAIS.find((x) => x.valor === c) ?? CANAIS[3];

/** Cor extra de uma peça (gramas por peça) */
export type CorExtra = { filamento_id: string | null; peso_g: number };

/** Peças iguais em cores diferentes: quantas de cada cor */
export type Variacao = {
  filamento_id: string | null; // rolo da cor 1
  quantidade: number;
  /** rolo de cada cor extra desta variação (mesma ordem de ItemPedido.cores) */
  extras?: (string | null)[];
};

export type ItemPedido = {
  chave: string; // só para a lista na tela
  produto_id: string | null;
  descricao: string;
  quantidade: number;
  preco_unitario: number;
  /** false = preço automático (segue o custo e a margem); true = o dono digitou o preço */
  preco_manual: boolean;
  /** peso e tempo de impressão de UMA bandeja (com pecas_por_bandeja = 1, de uma peça) */
  peso_g: number;
  tempo_min: number;
  /** acabamento é sempre por peça */
  tempo_acabamento_min: number;
  /** quantas peças saem juntas numa impressão; 1 = uma por vez */
  pecas_por_bandeja: number;
  filamento_id: string | null;
  /** cores extras; a principal (filamento_id) fica com peso_g - soma delas - purga */
  cores: CorExtra[];
  /** gramas de purga (troca de cor) por peça; já incluídas em peso_g */
  purga_g: number;
  /** se preenchido, cada cor tem a sua quantidade (soma = quantidade) e substitui filamento_id */
  variacoes: Variacao[];
  /** foto e link do modelo: uso interno, não saem no PDF */
  foto_url: string | null;
  link_modelo: string | null;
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
  negociando: boolean;
  perdido_em: string | null;
  motivo_perda: Motivo | null;
};

/** Link digitado -> endereço http(s) completo, ou null se não é um endereço (barra "javascript:" etc.) */
export function linkSeguro(texto: string | null | undefined) {
  const t = (texto ?? "").trim();
  if (!t) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`);
    return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
}

/** Nome para comparar: sem acento, minúsculo, espaços simples */
export const chaveNome = (t: string) =>
  t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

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

/** Orçamento sem contato há tantos dias é "parado" */
export const DIAS_PARADO = 3;
export const diasParado = (p: { created_at: string; contato_em?: string | null }, hoje: string) => diasEntre(diaDe(p.contato_em ?? p.created_at), hoje);

/** Atrasado = tem data, já passou, ainda não foi entregue e não é orçamento perdido */
export const estaAtrasado = (p: { data_entrega: string | null; status: string; perdido_em?: string | null }, hoje: string) =>
  !!p.data_entrega && p.data_entrega < hoje && p.status !== "entregue" && !p.perdido_em;

export const totaisPedido = (itens: Pick<ItemPedido, "quantidade" | "preco_unitario" | "custo_unitario">[], desconto: number) => {
  const subtotal = itens.reduce((s, i) => s + i.quantidade * i.preco_unitario, 0);
  const custo = itens.reduce((s, i) => s + i.quantidade * i.custo_unitario, 0);
  const total = Math.max(0, subtotal - desconto);
  return { subtotal, custo, total, lucro: total - custo };
};

/** Campos de um item que dizem quais rolos ele usa (vale para itens do banco ou do formulário) */
export type ItemCores = {
  quantidade: number;
  peso_g: number;
  pecas_por_bandeja?: number | null;
  filamento_id: string | null;
  cores?: CorExtra[] | null;
  variacoes?: Variacao[] | null;
  purga_g?: number | null;
};

/** Peças que saem juntas numa impressão (no mínimo 1) */
export const porBandeja = (i: { pecas_por_bandeja?: number | null }) => Math.max(1, Math.round(Number(i.pecas_por_bandeja) || 1));

/** Impressões necessárias: 100 peças, 25 por bandeja = 4; 90 peças = 4 (a última incompleta conta inteira) */
export const bandejas = (i: { quantidade: number; pecas_por_bandeja?: number | null }) => Math.ceil(Math.max(0, i.quantidade) / porBandeja(i));

/** Minutos de impressora para o item inteiro */
export const minutosImpressao = (i: { quantidade: number; tempo_min: number; pecas_por_bandeja?: number | null }) => bandejas(i) * (Number(i.tempo_min) || 0);

/** Gramas que o item inteiro gasta (proporcional às peças) */
export const gramasItem = (i: { quantidade: number; peso_g: number; pecas_por_bandeja?: number | null }) => ((Number(i.peso_g) || 0) * i.quantidade) / porBandeja(i);

/** Gramas por rolo que os itens consomem (mesma conta da baixa de estoque no banco) */
export function gramasPorRolo(itens: ItemCores[]) {
  const total = new Map<string, number>();
  const somar = (id: string | null | undefined, g: number) => {
    if (id && g > 0) total.set(id, (total.get(id) ?? 0) + g);
  };
  for (const i of itens) {
    // valores da bandeja divididos pelas peças dela = gramas por peça
    const porPeca = 1 / porBandeja(i);
    const peso = (Number(i.peso_g) || 0) * porPeca;
    const purga = (Number(i.purga_g) || 0) * porPeca;
    const cores = (Array.isArray(i.cores) ? i.cores : []).map((c) => ({ ...c, peso_g: (Number(c.peso_g) || 0) * porPeca }));
    const vars = (Array.isArray(i.variacoes) ? i.variacoes : []).filter((v) => v.quantidade > 0);
    const gExtras = cores.reduce((s, c) => s + (Number(c.peso_g) || 0), 0);
    const f = peso - purga > 0 ? peso / (peso - purga) : 1;
    const principal = peso - purga > 0 ? Math.max(peso - gExtras - purga, 0) * f : peso;
    if (!vars.length) {
      somar(i.filamento_id, principal * i.quantidade);
      cores.forEach((c) => somar(c.filamento_id, Number(c.peso_g) * f * i.quantidade));
    } else {
      for (const v of vars) {
        somar(v.filamento_id, principal * v.quantidade);
        cores.forEach((c, k) => somar(v.extras?.[k] ?? c.filamento_id, Number(c.peso_g) * f * v.quantidade));
      }
    }
  }
  return total;
}

/** Cores do item em texto: "Preto", "Amarelo/Branco" ou "1× Amarelo/Branco · 2× Preto/Dourado" */
export function descreverCores(i: ItemCores, nome: (id: string) => string | undefined) {
  const cores = Array.isArray(i.cores) ? i.cores : [];
  const vars = (Array.isArray(i.variacoes) ? i.variacoes : []).filter((v) => v.quantidade > 0);
  const junta = (ids: (string | null | undefined)[]) =>
    ids
      .map((id) => (id ? nome(id) : undefined))
      .filter(Boolean)
      .join("/");
  if (vars.length)
    return vars
      .map((v) => {
        const c = junta([v.filamento_id, ...cores.map((c, k) => v.extras?.[k] ?? c.filamento_id)]);
        return c ? `${v.quantidade}× ${c}` : "";
      })
      .filter(Boolean)
      .join(" · ");
  return junta([i.filamento_id, ...cores.map((c) => c.filamento_id)]);
}
