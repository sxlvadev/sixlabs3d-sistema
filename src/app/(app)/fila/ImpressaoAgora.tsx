"use client";

import { useState, useTransition } from "react";
import { TituloBloco } from "@/components/Cabecalho";
import { estaImprimindo, infoEstado } from "@/components/useImpressora";
import { formatarTempo } from "@/lib/custos";
import type { StatusImpressora } from "@/lib/impressora";
import { conferirImpressao, escolherPedido } from "./actions";
import type { CardFila } from "./ListaFila";

/** "hoje às 23:40", "amanhã às 02:10" ou "qui. às 08:00" */
function horaDoFim(restanteMin: number) {
  const fim = new Date(Date.now() + restanteMin * 60000);
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const n = Math.round((dia(fim) - dia(new Date())) / 86400000);
  const quando = n === 0 ? "hoje" : n === 1 ? "amanhã" : fim.toLocaleDateString("pt-BR", { weekday: "short" });
  return `${quando} às ${fim.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

type Props = {
  s: StatusImpressora | null;
  fila: CardFila[];
  /** undefined = não dá para saber de qual pedido é; null = não é de pedido */
  pedidoId: string | null | undefined;
  conferida: boolean;
};

export function ImpressaoAgora({ s, fila, pedidoId, conferida }: Props) {
  const [ocupado, iniciar] = useTransition();
  const [erro, setErro] = useState("");
  const fazer = (acao: () => Promise<{ erro?: string }>) =>
    iniciar(async () => {
      const r = await acao().catch(() => ({ erro: "Sem conexão." }));
      setErro(r.erro ?? "");
    });

  const st = s?.online ? infoEstado(s.estado) : null;
  const pedido = fila.find((p) => p.id === pedidoId);
  const imprimindo = !!s?.online && estaImprimindo(s.estado);
  const terminou = !!s?.online && ["FINISH", "FAILED"].includes(s.estado);
  const perguntar = imprimindo || (terminou && !conferida);
  const total = pedido?.tempos.length ?? 0;

  return (
    <section className="overflow-hidden rounded-xl bg-superficie">
      <TituloBloco>
        Impressora agora
        {st && (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] tracking-normal normal-case ${st.cor}`}>
            {s?.online && s.estado === "RUNNING" && <span className="pulso size-[7px] rounded-full bg-roxo" />}
            {st.rotulo}
          </span>
        )}
      </TituloBloco>
      <div className="p-4 text-sm">
        {!s ? (
          <p className="text-cinza/60">Conectando à impressora...</p>
        ) : !s.online ? (
          <p className="text-cinza/60">{s.erro ?? "Sem sinal da impressora (desligada ou sem internet)."} A previsão abaixo usa o tempo cadastrado nos pedidos.</p>
        ) : !imprimindo && !terminou ? (
          <p className="text-cinza/60">Nada imprimindo agora.</p>
        ) : (
          <>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                {pedido && (
                  <p className="text-[15px] font-bold wrap-anywhere">
                    <span className="text-cinza/60">#{pedido.numero}</span> {pedido.cliente}
                    {total > 1 && perguntar && <span className="text-roxo"> · bandeja {Math.min(pedido.feitas + 1, total)} de {total}</span>}
                  </p>
                )}
                <p className={pedido ? "mt-0.5 truncate text-xs text-cinza/60" : "truncate text-[15px] font-bold"}>{s.arquivo || "Arquivo sem nome"}</p>
              </div>
              <p className="text-4xl leading-none font-extrabold text-roxo">{s.progresso}%</p>
            </div>
            {imprimindo && (
              <>
                <div className="mt-3.5 h-3.5 overflow-hidden rounded bg-zinc-100" role="img" aria-label={`${s.progresso}% impresso`}>
                  <div className="camadas h-full bg-roxo transition-[width] duration-500" style={{ width: `${s.progresso}%` }} />
                </div>
                <p className="mt-2.5 text-[13px]">
                  <strong>Falta {formatarTempo(s.restanteMin)}</strong>
                  {s.estado === "PAUSE" ? " · pausada, veja a impressora" : ` · acaba ${horaDoFim(s.restanteMin)}`}
                  {s.totalCamadas > 0 && <span className="text-cinza/60"> · camada {s.camada}/{s.totalCamadas}</span>}
                </p>
              </>
            )}
            {s.erro !== 0 && <p className="mt-2 text-xs font-semibold text-red-600">Erro na impressora (código {s.erro.toString(16).toUpperCase()}): veja no app Bambu.</p>}

            {terminou && !conferida && pedido && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <p className="mr-1 font-semibold">{s.estado === "FAILED" ? "A impressão falhou ou foi cancelada." : `Deu certo no #${pedido.numero}?`}</p>
                {s.estado === "FINISH" && (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => fazer(() => conferirImpressao(s.tarefa, s.arquivo, pedido.id, true))}
                    className="min-h-11 rounded-md bg-roxo px-4 text-[13px] font-bold text-white disabled:opacity-60"
                  >
                    Deu certo
                  </button>
                )}
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => fazer(() => conferirImpressao(s.tarefa, s.arquivo, pedido.id, false))}
                  className="min-h-11 rounded-md bg-zinc-100 px-4 text-[13px] font-bold disabled:opacity-60"
                >
                  {s.estado === "FAILED" ? "Ok, vou refazer" : "Deu errado"}
                </button>
              </div>
            )}
            {terminou && conferida && <p className="mt-2 text-[13px] text-cinza/60">Impressão conferida.</p>}

            {perguntar && fila.length > 0 && (
              <label className="mt-3.5 flex flex-wrap items-center gap-2 text-[13px] font-semibold text-cinza/75">
                {pedidoId === undefined ? "De qual pedido é?" : "Pedido desta impressão"}
                <select
                  value={pedidoId === undefined ? "" : (pedidoId ?? "nenhum")}
                  disabled={ocupado}
                  onChange={(e) => {
                    const v = e.target.value;
                    fazer(() => escolherPedido(s.tarefa, s.arquivo, v === "nenhum" ? null : v));
                  }}
                  className="min-h-11 max-w-full min-w-0 flex-1 rounded-md bg-zinc-50 px-3 text-base text-cinza md:max-w-xs md:text-sm"
                >
                  {pedidoId === undefined && (
                    <option value="" disabled>
                      Escolher...
                    </option>
                  )}
                  {fila.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.numero} {p.cliente}
                    </option>
                  ))}
                  <option value="nenhum">Não é de pedido</option>
                </select>
              </label>
            )}
            {erro && <p role="alert" className="mt-2 text-xs text-red-600">{erro}</p>}
          </>
        )}
      </div>
    </section>
  );
}
