import Link from "next/link";
import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { createClient } from "@/lib/supabase/server";
import { descreverCores, diaDe, hojeISO, somarDias, totaisPedido } from "../pedidos/tipos";
import { faltaReceber, lerPagos } from "../pedidos/pagamentos";
import { Quadro, type CardPedido } from "./Quadro";

type LinhaKanban = {
  id: string;
  numero: number;
  status: string;
  canal: string;
  data_entrega: string | null;
  desconto: number;
  created_at: string;
  baixa_estoque_feita: boolean;
  entregue_em: string | null;
  clientes: { nome: string } | null;
  pedido_itens: ItemDoCard[] | null;
};

type ItemDoCard = {
  descricao: string;
  quantidade: number;
  preco_unitario: number;
  custo_unitario: number;
  ordem: number;
  peso_g: number;
  filamento_id: string | null;
  cores?: { filamento_id: string | null; peso_g: number }[] | null;
  variacoes?: { filamento_id: string | null; quantidade: number; extras?: (string | null)[] }[] | null;
};

async function Carregar() {
  const supabase = await createClient();
  const hoje = hojeISO();
  // entregues só dos últimos 14 dias, para a coluna não crescer para sempre
  const buscar = async (colunasItens: string) => {
    const r = await supabase
      .from("pedidos")
      .select(`id, numero, status, canal, data_entrega, desconto, created_at, baixa_estoque_feita, entregue_em, clientes(nome), pedido_itens(${colunasItens})`)
      .or(`status.neq.entregue,entregue_em.gte.${somarDias(hoje, -14)}`)
      .order("data_entrega", { ascending: true, nullsFirst: false });
    return { data: r.data as unknown as LinhaKanban[] | null, error: r.error };
  };
  const basicas = "descricao, quantidade, preco_unitario, custo_unitario, ordem, peso_g, filamento_id";
  let { data, error } = await buscar(`${basicas}, cores, variacoes`);
  // banco sem as migrações de cores (0007/0009): mostra sem as cores
  if (error) ({ data, error } = await buscar(basicas));
  const [{ data: rolos }, pagos] = await Promise.all([supabase.from("filamentos").select("id, cor"), lerPagos(supabase)]);
  const corDe = new Map((rolos ?? []).map((r) => [r.id, r.cor as string]));
  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar pedidos.</p>;

  const cards: CardPedido[] = (data ?? []).map((p) => {
    const itens = [...(p.pedido_itens ?? [])].sort((a, b) => a.ordem - b.ordem);
    const t = totaisPedido(
      itens.map((i) => ({ quantidade: i.quantidade, preco_unitario: Number(i.preco_unitario), custo_unitario: Number(i.custo_unitario) })),
      Number(p.desconto),
    );
    const cliente = p.clientes as unknown as { nome: string } | null;
    return {
      id: p.id,
      numero: p.numero,
      cliente: cliente?.nome ?? "Sem cliente",
      status: p.status,
      canal: p.canal,
      data_entrega: p.data_entrega,
      criado: diaDe(p.created_at),
      total: t.total,
      falta: pagos ? faltaReceber(t.total, pagos.get(p.id) ?? 0) : 0,
      resumo: itens
        .map((i) => {
          const cores = descreverCores(i, (fid) => corDe.get(fid));
          return `${i.quantidade}× ${i.descricao}${cores ? ` (${cores})` : ""}`;
        })
        .join(", "),
      baixa: p.baixa_estoque_feita,
    };
  });

  // a chave muda quando entra/sai pedido (ex.: excluído), para o quadro não ficar com a lista antiga
  return <Quadro key={cards.map((c) => c.id).join(",")} iniciais={cards} hoje={hoje} />;
}

export default function KanbanPage() {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Kanban</h1>
          <p className="text-xs text-cinza/60">Arraste os cards (no celular, segure um instante) ou use as setas</p>
        </div>
        <Link href="/pedidos/novo" className="shrink-0 rounded-lg bg-roxo px-4 py-2 whitespace-nowrap text-sm font-semibold text-white hover:bg-roxo-escuro">
          + Pedido
        </Link>
      </div>
      <Suspense fallback={<Carregando />}>
        <Carregar />
      </Suspense>
    </div>
  );
}
