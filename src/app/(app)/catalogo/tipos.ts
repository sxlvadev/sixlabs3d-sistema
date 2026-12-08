export const CATEGORIAS = [
  { valor: "corporativo", rotulo: "Corporativo", icone: "🏢" },
  { valor: "decorativo", rotulo: "Decorativo", icone: "🪴" },
  { valor: "personalizado", rotulo: "Personalizado", icone: "✨" },
  { valor: "chaveiros", rotulo: "Chaveiros", icone: "🔑" },
  { valor: "organizadores", rotulo: "Organizadores", icone: "🗂️" },
] as const;

export type Categoria = (typeof CATEGORIAS)[number]["valor"];

export type Produto = {
  id: string;
  nome: string;
  descricao: string | null;
  foto_url: string | null;
  categoria: Categoria;
  material: string;
  filamento_id: string | null;
  peso_medio_g: number;
  tempo_medio_min: number;
  tempo_acabamento_min: number;
  preco_manual: number | null;
  ativo: boolean;
};

export const paraProduto = (r: Record<string, unknown>): Produto => ({
  ...(r as Produto),
  peso_medio_g: Number(r.peso_medio_g),
  tempo_medio_min: Number(r.tempo_medio_min),
  tempo_acabamento_min: Number(r.tempo_acabamento_min),
  preco_manual: r.preco_manual == null ? null : Number(r.preco_manual),
});

export const rotuloCategoria = (c: string) => CATEGORIAS.find((x) => x.valor === c)?.rotulo ?? c;
