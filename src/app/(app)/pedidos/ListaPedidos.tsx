"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { reais } from "@/lib/format";
import { Apagar } from "@/components/Apagar";
import { apagarPedido } from "./actions";
import { BotaoNovo, Cabecalho } from "@/components/Cabecalho";
import { chaveNome, diasEntre, estaAtrasado, haDias, formatarData, infoCanal, infoStatus, MOTIVOS } from "./tipos";

export type LinhaPedido = {
  id: string;
  numero: number;
  cliente: string;
  status: string;
  canal: string;
  data_entrega: string | null;
  criado: string;
  perdido_em: string | null;
  motivo_perda: string | null;
  total: number;
  lucro: number;
  /** quanto falta receber; null se os pagamentos ainda não existem no banco */
  falta: number | null;
  /** quanto já foi pago */
  pago: number;
  qtdItens: number;
  /** "2× Vaso · 1× Placa" */
  itens: string;
};

/** filtros aceitos também pela URL (?filtro=...) */
const FILTROS = ["abertos", "atrasados", "areceber", "orcamento", "perdidos", "todos"];

const plural = (n: number, palavra: string) => `${n} ${palavra}${n === 1 ? "" : "s"}`;

export function ListaPedidos({ pedidos, hoje, filtroInicial }: { pedidos: LinhaPedido[]; hoje: string; filtroInicial?: string }) {
  // padrão: tudo que ainda não foi entregue
  const [filtro, setFiltro] = useState(FILTROS.includes(filtroInicial ?? "") ? filtroInicial! : "abertos");
  const [busca, setBusca] = useState("");

  const abertos = pedidos.filter((p) => p.status !== "entregue" && !p.perdido_em);
  const atrasados = pedidos.filter((p) => estaAtrasado(p, hoje));
  const devendo = pedidos.filter((p) => p.falta);
  const orcamentos = pedidos.filter((p) => p.status === "orcamento" && !p.perdido_em);
  const perdidos = pedidos.filter((p) => p.perdido_em);
  const aFaturar = abertos.reduce((s, p) => s + p.total, 0);
  const aReceber = devendo.reduce((s, p) => s + (p.falta ?? 0), 0);

  const grupos: Record<string, LinhaPedido[]> = { abertos, atrasados, areceber: devendo, orcamento: orcamentos, perdidos, todos: pedidos };
  const termo = chaveNome(busca);
  const visiveis = (grupos[filtro] ?? abertos).filter(
    (p) => !termo || chaveNome(`${p.numero} ${p.cliente} ${p.itens}`).includes(termo),
  );

  const chips = [
    { valor: "abertos", rotulo: "Em aberto", n: abertos.length },
    { valor: "atrasados", rotulo: "Atrasados", n: atrasados.length },
    { valor: "areceber", rotulo: "A receber", n: devendo.length },
    { valor: "orcamento", rotulo: "Orçamentos", n: orcamentos.length },
    { valor: "perdidos", rotulo: "Perdidos", n: perdidos.length },
    { valor: "todos", rotulo: "Todos", n: pedidos.length },
  ];

  return (
    <>
      <Cabecalho titulo="Pedidos" resumo={`${abertos.length} em aberto · ${reais(aFaturar)} a faturar`}>
        <BotaoNovo />
      </Cabecalho>

      <div className="space-y-4">
        <section className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <Resumo titulo="Em aberto" valor={String(abertos.length)} />
          <Resumo titulo="A faturar" valor={reais(aFaturar)} />
          <Resumo titulo="A receber" valor={reais(aReceber)} roxo={aReceber > 0} />
          <Resumo titulo="Atrasados" valor={String(atrasados.length)} roxo={atrasados.length > 0} />
        </section>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex min-h-[42px] flex-[1_1_260px] items-center gap-2 rounded-md bg-superficie px-3 text-cinza/60">
            <Search className="size-4 shrink-0" strokeWidth={2} aria-hidden />
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar cliente, número ou peça"
              aria-label="Buscar pedido"
              className="min-w-0 flex-1 bg-transparent text-sm text-cinza outline-none"
            />
          </label>
          <div className="-mx-4 flex max-w-[calc(100%+2rem)] gap-0.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:max-w-full md:px-0">
            <div className="flex shrink-0 gap-0.5 rounded-lg bg-superficie p-[3px]">
              {chips.map((c) => (
                <button
                  key={c.valor}
                  type="button"
                  onClick={() => setFiltro(c.valor)}
                  aria-pressed={filtro === c.valor}
                  className={`min-h-9 rounded-md px-3 text-[13px] font-semibold whitespace-nowrap ${
                    filtro === c.valor ? "bg-roxo-claro text-roxo" : "text-cinza/75 hover:text-cinza"
                  }`}
                >
                  {c.rotulo} <span className="opacity-70">{c.n}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {visiveis.length === 0 ? (
          <p className="rounded-xl bg-superficie p-8 text-center text-sm text-cinza/60">
            {pedidos.length === 0 ? "Nenhum pedido ainda." : busca ? "Nenhum pedido com essa busca." : "Nenhum pedido neste filtro."}
          </p>
        ) : (
          <section className="overflow-hidden rounded-xl bg-superficie">
            {/* cabeçalho da tabela só no computador; no celular cada pedido vira um cartão */}
            <div className="grid grid-cols-[56px_minmax(0,1.6fr)_120px_110px_1fr_110px] gap-3 pt-3.5 pr-14 pb-1.5 pl-4 text-[11px] font-bold tracking-wider text-cinza/60 uppercase max-lg:hidden">
              <span>Nº</span>
              <span>Cliente e itens</span>
              <span>Entrega</span>
              <span>Status</span>
              <span>Recebido</span>
              <span className="text-right">Total</span>
            </div>
            {visiveis.map((p) => (
              <Linha key={p.id} p={p} hoje={hoje} />
            ))}
          </section>
        )}
      </div>
    </>
  );
}

function Resumo({ titulo, valor, roxo }: { titulo: string; valor: string; roxo?: boolean }) {
  return (
    <div className="rounded-lg bg-superficie px-4 py-3.5">
      <p className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase">{titulo}</p>
      <p className={`mt-1 text-[22px] font-extrabold ${roxo ? "text-roxo" : ""}`}>{valor}</p>
    </div>
  );
}

function Linha({ p, hoje }: { p: LinhaPedido; hoje: string }) {
  const st = infoStatus(p.status);
  const atrasado = estaAtrasado(p, hoje);
  const dias = p.data_entrega ? diasEntre(hoje, p.data_entrega) : null;
  const quando =
    p.status === "orcamento"
      ? `criado ${haDias(diasEntre(p.criado, hoje))}`
      : p.status === "entregue" || dias == null
        ? ""
        : atrasado
          ? `atrasado ${plural(-dias, "dia")}`
          : dias === 0
            ? "hoje"
            : dias === 1
              ? "amanhã"
              : `em ${dias} dias`;

  const pct = p.total > 0 ? Math.min(100, Math.round((p.pago / p.total) * 100)) : 0;
  const recebido =
    p.perdido_em ? `motivo: ${MOTIVOS.find((m) => m.valor === p.motivo_perda)?.rotulo.toLowerCase() ?? "outro"}` : p.status === "orcamento" ? "aguardando resposta" : p.falta == null ? "" : !p.falta ? "pago" : p.pago > 0 ? `${reais(p.pago)} de ${reais(p.total)}` : `falta ${reais(p.falta)}`;

  return (
    <div className={`flex items-center pr-2 hover:bg-zinc-50 ${atrasado ? "bg-roxo-claro/60" : ""}`}>
      <Link
        href={`/pedidos/${p.id}`}
        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 py-3 pr-2 pl-4 lg:grid-cols-[56px_minmax(0,1.6fr)_120px_110px_1fr_110px] lg:items-center"
      >
        <span className="text-[13px] font-bold text-cinza/60 max-lg:hidden">#{p.numero}</span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold">
            <span className="text-cinza/60 lg:hidden">#{p.numero} </span>
            {p.cliente}
          </span>
          <span className="block truncate text-xs text-cinza/60">
            {infoCanal(p.canal).rotulo} · {p.itens || "sem itens"}
          </span>
        </span>
        <span className={`text-[13px] max-lg:col-start-1 max-lg:row-start-2 ${atrasado ? "font-bold text-red-700" : "font-medium"}`}>
          {formatarData(p.data_entrega)}
          <span className="block text-[11px] font-medium max-lg:ml-1.5 max-lg:inline">{quando}</span>
        </span>
        <span className="max-lg:col-start-2 max-lg:row-start-1 max-lg:text-right">
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cor}`}>{p.perdido_em ? "Perdido" : st.rotulo}</span>
        </span>
        <span className="flex flex-col gap-1 max-lg:col-span-2">
          {p.status !== "orcamento" && p.falta != null && (
            <span className="h-1.5 overflow-hidden rounded-sm bg-zinc-100">
              <span className="block h-full bg-roxo" style={{ width: `${pct}%` }} />
            </span>
          )}
          <span className={`text-[11px] font-semibold ${p.falta ? "text-roxo" : "text-cinza/60"}`}>{recebido}</span>
        </span>
        <span className="text-right max-lg:col-start-2 max-lg:row-start-2">
          <b className="text-sm whitespace-nowrap">{reais(p.total)}</b>
          <span className="block text-[11px] whitespace-nowrap text-roxo">lucro {reais(p.lucro)}</span>
        </span>
      </Link>
      <Apagar
        nome={`o pedido #${p.numero}`}
        detalhe={`${p.cliente} · ${reais(p.total)}.${p.pago > 0 ? ` Os ${reais(p.pago)} já recebidos somem do Caixa junto com ele.` : ""} Se o filamento já foi descontado, ele volta para o estoque.`}
        acao={() => apagarPedido(p.id)}
      />
    </div>
  );
}
