import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { ListaPedidos, type LinhaPedido } from "./ListaPedidos";
import { BotaoNovo, Cabecalho } from "@/components/Cabecalho";
import { aReceber, lerPagos } from "./pagamentos";
import { diaDe, hojeISO, totaisPedido } from "./tipos";

async function Carregar({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { filtro } = await searchParams;
  const supabase = await createClient();
  const pedidos = supabase
    .from("pedidos")
    .select("id, numero, status, canal, data_entrega, desconto, created_at, perdido_em, motivo_perda, clientes(nome), pedido_itens(descricao, quantidade, preco_unitario, custo_unitario)")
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
      perdido_em: p.perdido_em,
      motivo_perda: p.motivo_perda,
      total: t.total,
      lucro: t.lucro,
      falta: pagos ? aReceber({ status: p.status, total: t.total }, pagos.get(p.id) ?? 0) : null,
      pago: pagos?.get(p.id) ?? 0,
      qtdItens: itens.reduce((s, i) => s + i.quantidade, 0),
      itens: (p.pedido_itens ?? []).map((i) => `${i.quantidade}× ${i.descricao}`).join(" · "),
    };
  });

  return <ListaPedidos pedidos={linhas} hoje={hojeISO()} filtroInicial={filtro} />;
}

export default function PedidosPage({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Suspense
        fallback={
          <>
            <Cabecalho titulo="Pedidos">
              <BotaoNovo />
            </Cabecalho>
            <p className="carregando text-sm text-cinza/60">Carregando...</p>
          </>
        }
      >
        <Carregar searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
