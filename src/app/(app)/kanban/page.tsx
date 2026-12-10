import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { diaDe, hojeISO, somarDias, totaisPedido } from "../pedidos/tipos";
import { Quadro, type CardPedido } from "./Quadro";

async function Carregar() {
  const supabase = await createClient();
  const hoje = hojeISO();
  // entregues só dos últimos 14 dias, para a coluna não crescer para sempre
  const { data, error } = await supabase
    .from("pedidos")
    .select("id, numero, status, canal, data_entrega, desconto, created_at, baixa_estoque_feita, entregue_em, clientes(nome), pedido_itens(descricao, quantidade, preco_unitario, custo_unitario, ordem)")
    .or(`status.neq.entregue,entregue_em.gte.${somarDias(hoje, -14)}`)
    .order("data_entrega", { ascending: true, nullsFirst: false });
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
      resumo: itens.map((i) => `${i.quantidade}× ${i.descricao}`).join(", "),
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
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Carregar />
      </Suspense>
    </div>
  );
}
