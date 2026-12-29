import type { createClient } from "@/lib/supabase/server";
import { bandejas, descreverCores, minutosImpressao, type ItemCores } from "../pedidos/tipos";
import { preverFila, type Impressao } from "./previsao";
import type { CardFila } from "./ListaFila";

type ItemBanco = ItemCores & { descricao: string; tempo_min: number; pecas_por_bandeja?: number | null; ordem: number; foto_url: string | null; link_modelo: string | null };
type LinhaBanco = { id: string; numero: number; status: string; data_entrega: string | null; bandejas_feitas?: number; clientes: { nome: string } | null; pedido_itens: ItemBanco[] | null };

/** Pedidos aprovados e produzindo, na ordem de impressão; null se deu erro */
export async function lerFila(supabase: Awaited<ReturnType<typeof createClient>>, horasDia: number, hoje: string): Promise<CardFila[] | null> {
  const buscar = async (extras: string) => {
    const r = await supabase
      .from("pedidos")
      .select(`id, numero, status, data_entrega, clientes(nome), pedido_itens(descricao, quantidade, peso_g, tempo_min, pecas_por_bandeja, ordem, filamento_id, cores, variacoes, foto_url, link_modelo)${extras}`)
      .in("status", ["aprovado", "produzindo"]);
    return { data: r.data as unknown as LinhaBanco[] | null, error: r.error };
  };
  const [primeira, { data: rolos }] = await Promise.all([buscar(", bandejas_feitas"), supabase.from("filamentos").select("id, cor")]);
  // banco sem a migração 0021: mostra sem as bandejas feitas
  const { data, error } = primeira.error ? await buscar("") : primeira;
  if (error || !data) return null;

  const corDe = new Map((rolos ?? []).map((r) => [r.id, r.cor as string]));
  const linhas = data.map((p) => {
    const itens = [...(p.pedido_itens ?? [])].sort((a, b) => a.ordem - b.ordem);
    const tempos = itens.flatMap((i) => Array<number>(bandejas(i)).fill(Number(i.tempo_min) || 0));
    return {
      id: p.id,
      numero: p.numero,
      cliente: p.clientes?.nome ?? "Sem cliente",
      status: p.status,
      data_entrega: p.data_entrega,
      tempos,
      feitas: Math.min(p.bandejas_feitas ?? 0, tempos.length),
      semTempo: itens.some((i) => !i.tempo_min),
      itens: itens.map((i) => ({
        descricao: i.descricao,
        quantidade: i.quantidade,
        cores: descreverCores(i, (id) => corDe.get(id)),
        minutos: minutosImpressao(i),
        foto_url: i.foto_url,
        link_modelo: i.link_modelo,
      })),
    };
  });
  return preverFila(linhas, horasDia, hoje);
}

/** Últimas impressões com pedido escolhido ou já conferidas (vazio se o banco não tem a 0021) */
export async function lerImpressoes(supabase: Awaited<ReturnType<typeof createClient>>): Promise<Impressao[]> {
  const { data } = await supabase.from("impressoes").select("tarefa, pedido_id, resultado").order("created_at", { ascending: false }).limit(20);
  return data ?? [];
}
