"use client";

import { Icone } from "@/components/Icone";
import Link from "next/link";
import { useState } from "react";
import { reais } from "@/lib/format";
import { STATUS, diasEntre, estaAtrasado, haDias, formatarData, infoCanal, infoStatus } from "./tipos";

export type LinhaPedido = {
  id: string;
  numero: number;
  cliente: string;
  status: string;
  canal: string;
  data_entrega: string | null;
  criado: string;
  total: number;
  lucro: number;
  /** quanto falta receber; null se os pagamentos ainda não existem no banco */
  falta: number | null;
  qtdItens: number;
};

export function ListaPedidos({ pedidos, hoje, filtroInicial = "abertos" }: { pedidos: LinhaPedido[]; hoje: string; filtroInicial?: string }) {
  // padrão: tudo que ainda não foi entregue
  const [filtro, setFiltro] = useState(filtroInicial);
  const visiveis = pedidos.filter((p) =>
    filtro === "abertos" ? p.status !== "entregue" : filtro === "atrasados" ? estaAtrasado(p, hoje) : filtro === "areceber" ? !!p.falta : filtro === "todos" || p.status === filtro,
  );
  const devendo = pedidos.filter((p) => p.falta);
  const atrasados = pedidos.filter((p) => estaAtrasado(p, hoje)).length;

  return (
    <div className="space-y-3">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
        <Chip ativo={filtro === "abertos"} onClick={() => setFiltro("abertos")}>Em aberto</Chip>
        {atrasados > 0 && (
          <Chip ativo={filtro === "atrasados"} onClick={() => setFiltro("atrasados")} alerta>
            Atrasados ({atrasados})
          </Chip>
        )}
        {(devendo.length > 0 || filtro === "areceber") && (
          <Chip ativo={filtro === "areceber"} onClick={() => setFiltro("areceber")}>
            A receber ({devendo.length})
          </Chip>
        )}
        {STATUS.map((s) => (
          <Chip key={s.valor} ativo={filtro === s.valor} onClick={() => setFiltro(s.valor)}>
            {s.rotulo}
          </Chip>
        ))}
        <Chip ativo={filtro === "todos"} onClick={() => setFiltro("todos")}>Todos</Chip>
      </div>

      {filtro === "areceber" && devendo.length > 0 && (
        <p className="text-sm text-cinza/70">
          Falta receber <b className="text-cinza">{reais(devendo.reduce((s, p) => s + (p.falta ?? 0), 0))}</b> de pedidos aprovados ou entregues.
        </p>
      )}

      {visiveis.length === 0 && (
        <p className="rounded-lg bg-superficie p-8 text-center text-sm text-cinza/60 border border-linha">
          {pedidos.length === 0 ? "Nenhum pedido ainda." : "Nenhum pedido neste filtro."}
        </p>
      )}

      <ul className="space-y-2">
        {visiveis.map((p) => {
          const st = infoStatus(p.status);
          const atrasado = estaAtrasado(p, hoje);
          return (
            <li key={p.id}>
              <Link
                href={`/pedidos/${p.id}`}
                className={`block rounded-lg border bg-superficie p-3 transition-colors hover:border-zinc-400 ${atrasado ? "border-red-300" : "border-linha"}`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-cinza/50">#{p.numero}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.cliente}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.cor}`}>{st.rotulo}</span>
                </div>
                <div className="mt-1 flex items-end justify-between gap-3 text-sm text-cinza/70">
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <Icone i={infoCanal(p.canal).icone} className="size-3.5 shrink-0" /> {p.qtdItens} {p.qtdItens === 1 ? "item" : "itens"} ·{" "}
                      <span className={atrasado ? "font-bold text-red-600" : ""}>
                        {formatarData(p.data_entrega)}
                        {atrasado && " · atrasado"}
                      </span>
                    </span>
                    {p.status !== "orcamento" && p.falta != null && (
                      <span className={`block text-xs font-semibold ${p.falta ? "text-amber-800" : "text-green-700"}`}>{p.falta ? `Falta receber ${reais(p.falta)}` : "Pago"}</span>
                    )}
                    {p.status === "orcamento" && <span className="block text-xs text-cinza/50">criado {haDias(diasEntre(p.criado, hoje))}</span>}
                  </span>
                  <span className="shrink-0 text-right whitespace-nowrap">
                    <b className="text-cinza">{reais(p.total)}</b>
                    <span className={`block text-[11px] ${p.lucro < 0 ? "text-red-600" : "text-green-700"}`}>lucro {reais(p.lucro)}</span>
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Chip({ ativo, onClick, children, alerta }: { ativo: boolean; onClick: () => void; children: React.ReactNode; alerta?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-10 shrink-0 rounded-md px-3 py-1.5 text-sm md:min-h-0 ${
        ativo ? (alerta ? "bg-red-600 text-white" : "bg-roxo text-white") : alerta ? "bg-red-50 text-red-700" : "border border-linha bg-superficie text-cinza"
      }`}
    >
      {children}
    </button>
  );
}
