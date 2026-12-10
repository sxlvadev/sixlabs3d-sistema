import type { Configuracoes } from "./configuracoes";

export type ParamsCusto = Pick<
  Configuracoes,
  | "tarifa_kwh"
  | "consumo_impressora_w"
  | "desgaste_por_hora"
  | "custo_hora_acabamento"
  | "margem_falha_pct"
  | "margem_lucro_padrao_pct"
>;

export type EntradaCusto = {
  peso_g: number;
  tempo_min: number;
  tempo_acabamento_min: number;
  preco_kg: number;
};

export type DetalheCusto = {
  filamento: number;
  energia: number;
  desgaste: number;
  acabamento: number;
  subtotal: number;
  falha: number;
  total: number;
  precoEstimado: number;
};

const arred = (v: number) => Math.round(v * 100) / 100;

/** Custo de UMA peça, conforme a fórmula do CLAUDE.md */
export function calcularCusto(e: EntradaCusto, p: ParamsCusto): DetalheCusto {
  const horas = e.tempo_min / 60;
  const filamento = (e.peso_g / 1000) * e.preco_kg;
  const energia = horas * (p.consumo_impressora_w / 1000) * p.tarifa_kwh;
  const desgaste = horas * p.desgaste_por_hora;
  const acabamento = (e.tempo_acabamento_min / 60) * p.custo_hora_acabamento;
  const subtotal = filamento + energia + desgaste + acabamento;
  const falha = subtotal * (p.margem_falha_pct / 100);
  const total = subtotal + falha;
  const precoEstimado = total * (1 + p.margem_lucro_padrao_pct / 100);
  return {
    filamento: arred(filamento),
    energia: arred(energia),
    desgaste: arred(desgaste),
    acabamento: arred(acabamento),
    subtotal: arred(subtotal),
    falha: arred(falha),
    total: arred(total),
    // preço "redondo": arredonda para cima nos 50 centavos
    precoEstimado: Math.ceil(precoEstimado * 2) / 2,
  };
}

/** Preço efetivo: manual, se houver; senão o estimado */
export const precoEfetivo = (manual: number | null | undefined, estimado: number) =>
  manual != null ? manual : estimado;

export const lucro = (preco: number, custo: number) => ({
  valor: arred(preco - custo),
  margemPct: preco > 0 ? Math.round(((preco - custo) / preco) * 100) : 0,
});

/** Preço/kg para o custo: o rolo escolhido, senão a média dos rolos ativos do mesmo material */
export function precoKgPara(
  material: string,
  filamentoId: string | null,
  filamentos: { id: string; material: string; preco_kg: number; ativo: boolean }[],
) {
  const escolhido = filamentoId ? filamentos.find((f) => f.id === filamentoId) : undefined;
  if (escolhido) return { precoKg: escolhido.preco_kg, origem: "rolo" as const };
  const mesmos = filamentos.filter(
    (f) => f.ativo && f.material.toLowerCase() === material.toLowerCase() && f.preco_kg > 0,
  );
  if (mesmos.length === 0) return { precoKg: 0, origem: "nenhum" as const };
  const media = mesmos.reduce((s, f) => s + f.preco_kg, 0) / mesmos.length;
  return { precoKg: arred(media), origem: "media" as const };
}

/**
 * Preço/kg de uma peça com várias cores: média ponderada pelo peso de cada cor.
 * pesoTotal = peso da peça (com purga); a principal fica com o que sobra depois das extras e da purga.
 * A purga se espalha entre as cores na mesma proporção, então não muda a média.
 */
export function precoKgItem(
  material: string,
  filamentoId: string | null,
  cores: { filamento_id: string | null; peso_g: number }[],
  pesoTotal: number,
  filamentos: { id: string; material: string; preco_kg: number; ativo: boolean }[],
  purga = 0,
) {
  const principal = precoKgPara(material, filamentoId, filamentos).precoKg;
  const extras = cores.filter((c) => c.peso_g > 0);
  if (extras.length === 0) return principal;
  const gExtras = extras.reduce((s, c) => s + c.peso_g, 0);
  const gPrincipal = Math.max(pesoTotal - gExtras - purga, 0);
  const total = gPrincipal + gExtras;
  const soma =
    gPrincipal * principal + extras.reduce((s, c) => s + c.peso_g * precoKgPara(material, c.filamento_id, filamentos).precoKg, 0);
  return total > 0 ? arred(soma / total) : principal;
}

export function formatarTempo(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m}min`;
}
