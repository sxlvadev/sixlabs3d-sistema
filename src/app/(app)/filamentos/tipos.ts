export type Filamento = {
  id: string;
  material: string;
  cor: string;
  marca: string | null;
  cor_hex: string | null;
  gramas_restantes: number;
  preco_kg: number;
  ativo: boolean;
};

export const MATERIAIS = ["PLA", "PLA Silk", "PLA Matte", "PETG", "ABS", "ASA", "TPU", "PA/Nylon", "PC", "Outro"];

export const nomeFilamento = (f: Pick<Filamento, "material" | "cor" | "marca">) =>
  `${f.material} ${f.cor}${f.marca ? ` · ${f.marca}` : ""}`;

/** numeric do Postgres pode chegar como string */
export const paraFilamento = (r: Record<string, unknown>): Filamento => ({
  ...(r as Filamento),
  gramas_restantes: Number(r.gramas_restantes),
  preco_kg: Number(r.preco_kg),
});

/** De onde saiu o dinheiro do rolo */
export const PAGOU = [
  { valor: "caixa", rotulo: "Caixa da empresa" },
  { valor: "bolso", rotulo: "Meu bolso" },
  { valor: "nao", rotulo: "Não é compra" },
] as const;
export type Pagou = (typeof PAGOU)[number]["valor"];
