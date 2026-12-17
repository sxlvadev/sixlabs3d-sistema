import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { FormPedido } from "../FormPedido";
import { excluirPedido } from "../actions";
import { dadosFormPedido } from "../dados";
import { diaDe, diasEntre, estaAtrasado, haDias, hojeISO, totaisPedido, type ItemPedido, type Pedido } from "../tipos";
import type { Pagamento } from "../pagamentos";
import { BotaoExcluir } from "./BotaoExcluir";
import { Pagamentos } from "./Pagamentos";

async function Carregar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: p }, { data: itens }, { data: pagos }, d] = await Promise.all([
    supabase.from("pedidos").select("*").eq("id", id).maybeSingle(),
    supabase.from("pedido_itens").select("*").eq("pedido_id", id).order("ordem"),
    supabase.from("pagamentos").select("id, valor, forma, pago_em").eq("pedido_id", id).order("pago_em").order("created_at"),
    dadosFormPedido(),
  ]);
  if (!p) notFound();

  const pedido: Pedido = { ...p, desconto: Number(p.desconto) };
  const itensIniciais: ItemPedido[] = (itens ?? []).map((i) => ({
    chave: i.id,
    produto_id: i.produto_id,
    descricao: i.descricao,
    quantidade: i.quantidade,
    preco_unitario: Number(i.preco_unitario),
    // itens de antes da migração 0013 têm preço digitado: tratados como manuais
    preco_manual: i.preco_manual ?? true,
    peso_g: Number(i.peso_g),
    tempo_min: i.tempo_min,
    tempo_acabamento_min: i.tempo_acabamento_min,
    pecas_por_bandeja: i.pecas_por_bandeja ?? 1,
    filamento_id: i.filamento_id,
    cores: Array.isArray(i.cores) ? i.cores : [],
    purga_g: Number(i.purga_g) || 0,
    variacoes: Array.isArray(i.variacoes) ? i.variacoes : [],
    foto_url: i.foto_url ?? null,
    link_modelo: i.link_modelo ?? null,
    custo_unitario: Number(i.custo_unitario),
  }));

  const criado = new Date(p.created_at);
  const hoje = hojeISO();
  const criadoTexto = `Criado em ${criado.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })} às ${criado.toLocaleTimeString("pt-BR", { timeZone: "America/Fortaleza", hour: "2-digit", minute: "2-digit" })}`;
  const duracao = p.entregue_em
    ? ` · entregue ${diasEntre(diaDe(p.created_at), diaDe(p.entregue_em))} dia(s) depois`
    : ` (${haDias(diasEntre(diaDe(p.created_at), hoje))})`;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="text-xl font-bold">Pedido #{p.numero}</h1>
            {estaAtrasado(p, hoje) && (
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">ATRASADO</span>
            )}
          </div>
          <p className="text-xs text-cinza/55">{criadoTexto}{duracao}</p>
        </div>
        <a
          href={`/pedidos/${p.id}/orcamento`}
          target="_blank"
          aria-label="Orçamento em PDF"
          className="ml-auto shrink-0 rounded-lg border border-roxo px-3 py-2 whitespace-nowrap text-sm font-semibold text-roxo hover:bg-roxo-claro"
        >
          <span className="max-sm:hidden">Orçamento </span>PDF
        </a>
      </div>
      {/* pagos é null enquanto a migração 0012 não rodou */}
      {pagos && (
        <Pagamentos
          pedido={p.id}
          total={totaisPedido(itensIniciais, pedido.desconto).total}
          pagamentos={pagos.map((x) => ({ ...x, valor: Number(x.valor) })) as Pagamento[]}
          hoje={hoje}
        />
      )}
      <FormPedido pedido={pedido} itensIniciais={itensIniciais} {...d} entregaPadrao="" />
      <BotaoExcluir id={p.id} numero={p.numero} acao={excluirPedido} />
    </div>
  );
}

export default function EditarPedidoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Carregar params={params} />
      </Suspense>
    </div>
  );
}
