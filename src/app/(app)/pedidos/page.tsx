import Link from "next/link";
import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { createClient } from "@/lib/supabase/server";
import { ListaPedidos, type LinhaPedido } from "./ListaPedidos";
import { aReceber, lerPagos } from "./pagamentos";
import { STATUS, diaDe, hojeISO, totaisPedido } from "./tipos";

// filtros que podem vir na URL (links do Painel)
const FILTROS: string[] = ["abertos", "atrasados", "areceber", "todos", ...STATUS.map((s) => s.valor)];

async function Carregar({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { filtro } = await searchParams;
  const supabase = await createClient();
  const pedidos = supabase
    .from("pedidos")
    .select("id, numero, status, canal, data_entrega, desconto, created_at, clientes(nome), pedido_itens(quantidade, preco_unitario, custo_unitario)")
    .order("data_entrega", { ascending: true, nullsFirst: false })
    .order("numero", { ascending: false });
  const [{ data, error }, pagos] = await Promise.all([pedidos, lerPagos(supabase)]);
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
      falta: pagos ? aReceber({ status: p.status, total: t.total }, pagos.get(p.id) ?? 0) : null,
      qtdItens: itens.reduce((s, i) => s + i.quantidade, 0),
    };
  });

  return <ListaPedidos pedidos={linhas} hoje={hojeISO()} filtroInicial={filtro && FILTROS.includes(filtro) ? filtro : undefined} />;
}

export default function PedidosPage({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Pedidos</h1>
        <Link href="/pedidos/novo" className="rounded-lg bg-roxo px-4 py-2 text-sm font-semibold text-white hover:bg-roxo-escuro">
          + Novo pedido
        </Link>
      </div>
      <Suspense fallback={<Carregando />}>
        <Carregar searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
