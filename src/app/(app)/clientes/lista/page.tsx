import { Suspense } from "react";
import { BotaoNovo, Cabecalho } from "@/components/Cabecalho";
import { createClient } from "@/lib/supabase/server";
import { diaDe, diasEntre, haDias, hojeISO, totaisPedido } from "../../pedidos/tipos";
import { ListaClientes, type ResumoCliente } from "./ListaClientes";
import type { Cliente } from "../FormCliente";
import { Abas } from "../Abas";

type PedidoBanco = {
  cliente_id: string | null;
  status: string;
  desconto: number;
  created_at: string;
  pedido_itens: { quantidade: number; preco_unitario: number; custo_unitario: number }[] | null;
};

async function Carregar() {
  const supabase = await createClient();
  const [{ data, error }, { data: pedidos }] = await Promise.all([
    supabase.from("clientes").select("id, nome, whatsapp, email, tipo, cnpj, observacoes").order("nome"),
    supabase.from("pedidos").select("cliente_id, status, desconto, created_at, pedido_itens(quantidade, preco_unitario, custo_unitario)").not("cliente_id", "is", null),
  ]);
  if (error) {
    return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar clientes.</p>;
  }
  const clientes = (data ?? []) as Cliente[];

  // pedidos (do Aprovado em diante) e total por cliente; orçamentos contam à parte
  const hoje = hojeISO();
  const resumo: Record<string, ResumoCliente> = {};
  for (const p of (pedidos ?? []) as unknown as PedidoBanco[]) {
    const r = (resumo[p.cliente_id!] ??= { pedidos: 0, orcamentos: 0, total: 0, ultimo: "" });
    if (p.status === "orcamento") r.orcamentos++;
    else {
      r.pedidos++;
      const itens = (p.pedido_itens ?? []).map((i) => ({ quantidade: Number(i.quantidade), preco_unitario: Number(i.preco_unitario), custo_unitario: Number(i.custo_unitario) }));
      r.total += totaisPedido(itens, Number(p.desconto)).total;
    }
    const dia = diaDe(p.created_at);
    if (dia > r.ultimo) r.ultimo = dia;
  }
  for (const r of Object.values(resumo)) r.ultimo = haDias(diasEntre(r.ultimo, hoje));

  const pj = clientes.filter((c) => c.tipo === "PJ").length;
  return (
    <>
      <Cabecalho
        titulo="Clientes"
        resumo={`${clientes.length} ${clientes.length === 1 ? "cliente" : "clientes"}${pj ? ` · ${pj} ${pj === 1 ? "empresa" : "empresas"}` : ""}`}
      >
        <BotaoNovo href="/clientes/novo" rotulo="Novo cliente" />
      </Cabecalho>
      <Abas atual="/clientes/lista" />
      <ListaClientes clientes={clientes} resumo={resumo} />
    </>
  );
}

export default function ListaClientesPage() {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Suspense
        fallback={
          <>
            <Cabecalho titulo="Clientes" />
            <p className="carregando text-sm text-cinza/60">Carregando...</p>
          </>
        }
      >
        <Carregar />
      </Suspense>
    </div>
  );
}
