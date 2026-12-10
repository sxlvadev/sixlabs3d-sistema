import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ListaPedidos, type LinhaPedido } from "./ListaPedidos";
import { diaDe, hojeISO, totaisPedido } from "./tipos";

async function Carregar() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("pedidos")
    .select("id, numero, status, canal, data_entrega, desconto, created_at, clientes(nome), pedido_itens(quantidade, preco_unitario, custo_unitario)")
    .order("data_entrega", { ascending: true, nullsFirst: false })
    .order("numero", { ascending: false });
  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar pedidos.</p>;

  const linhas: LinhaPedido[] = (data ?? []).map((p) => {
    const itens = (p.pedido_itens ?? []).map((i) => ({
      quantidade: i.quantidade,
      preco_unitario: Number(i.preco_unitario),
      custo_unitario: Number(i.custo_unitario),
    }));
    const t = totaisPedido(itens, Number(p.desconto));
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
      lucro: t.lucro,
      qtdItens: itens.reduce((s, i) => s + i.quantidade, 0),
    };
  });

  return <ListaPedidos pedidos={linhas} hoje={hojeISO()} />;
}

export default function PedidosPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Pedidos</h1>
        <Link href="/pedidos/novo" className="rounded-lg bg-roxo px-4 py-2 text-sm font-semibold text-white hover:bg-roxo-escuro">
          + Novo pedido
        </Link>
      </div>
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Carregar />
      </Suspense>
    </div>
  );
}
