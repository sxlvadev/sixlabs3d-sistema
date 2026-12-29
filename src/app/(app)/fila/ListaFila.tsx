"use client";

import { ExternalLink, ImageIcon } from "lucide-react";
import Link from "next/link";
import { TituloBloco } from "@/components/Cabecalho";
import { estaImprimindo, useImpressora } from "@/components/useImpressora";
import { formatarTempo } from "@/lib/custos";
import { diasEntre, formatarData, infoStatus, linkSeguro, somarDias } from "../pedidos/tipos";
import { Bandejas } from "./Bandejas";
import { BotaoAvancar } from "./BotaoAvancar";
import { ImpressaoAgora } from "./ImpressaoAgora";
import { pedidoDaImpressao, preverFila, type AoVivo, type Impressao } from "./previsao";

export type CardFila = {
  id: string;
  numero: number;
  cliente: string;
  status: string;
  data_entrega: string | null;
  /** minutos de cada bandeja e quantas já saíram */
  tempos: number[];
  feitas: number;
  /** impressão que ainda falta */
  minutos: number;
  pronto: string;
  naoDaTempo: boolean;
  /** minutos de impressora desde hoje: onde a barra começa e termina na linha do tempo */
  inicio: number;
  fim: number;
  /** minutos além do que cabe até a entrega */
  falta: number;
  /** algum item está sem tempo de impressão: a previsão fica otimista demais */
  semTempo: boolean;
  itens: { descricao: string; quantidade: number; cores: string; minutos: number; foto_url: string | null; link_modelo: string | null }[];
};

const semana = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");

export function ListaFila({ pedidos, impressoes, horasDia, hoje }: { pedidos: CardFila[]; impressoes: Impressao[]; horasDia: number; hoje: string }) {
  const s = useImpressora();
  const escolha = s?.online ? impressoes.find((i) => i.tarefa === s.tarefa) : undefined;
  const { pedidoId, palpite } = s?.online ? pedidoDaImpressao(s.arquivo, escolha, pedidos) : { pedidoId: undefined, palpite: true };
  const conferida = !!escolha?.resultado;
  // terminada e ainda não conferida: não falta nada da bandeja, desde que o pedido seja certo
  const vivo: AoVivo | null =
    s?.online && pedidoId !== undefined && !conferida
      ? estaImprimindo(s.estado)
        ? { pedidoId, restanteMin: s.restanteMin }
        : s.estado === "FINISH" && !palpite
          ? { pedidoId, restanteMin: 0 }
          : null
      : null;
  const fila = preverFila(pedidos, horasDia, hoje, vivo);
  const painel = <ImpressaoAgora s={s} fila={fila} pedidoId={pedidoId} conferida={conferida} />;

  if (!fila.length)
    return (
      <div className="space-y-4">
        {painel}
        <p className="rounded-xl bg-superficie p-8 text-center text-sm text-cinza/60">Nada para imprimir. Pedidos aprovados aparecem aqui.</p>
      </div>
    );

  const porDia = horasDia * 60;
  const total = fila.reduce((s, p) => s + p.minutos, 0);
  const atrasados = fila.filter((p) => p.naoDaTempo);
  const produzindo = fila.filter((p) => p.status === "produzindo").length;
  const fim = fila[fila.length - 1].pronto;

  // dias da linha do tempo: até acabar a fila e mostrar as entregas (no máximo duas semanas)
  const ultimoPrazo = Math.max(0, ...fila.map((p) => (p.data_entrega ? diasEntre(hoje, p.data_entrega) + 1 : 0)));
  const nDias = Math.min(14, Math.max(3, Math.ceil(total / porDia), ultimoPrazo));
  const escala = nDias * porDia;
  const pct = (min: number) => `${Math.max(0, Math.min(100, (min / escala) * 100))}%`;

  return (
    <div className="space-y-4">
      {painel}
      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Resumo titulo="Na fila" valor={formatarTempo(total)} detalhe={`${fila.length} ${fila.length === 1 ? "pedido" : "pedidos"}`} />
        <Resumo titulo="Termina" valor={`${semana(fim).replace(/^./, (l) => l.toUpperCase())}, ${formatarData(fim)}`} detalhe={`com ${horasDia.toLocaleString("pt-BR")}h por dia`} />
        <Resumo titulo="Produzindo" valor={String(produzindo)} detalhe={`${fila.length - produzindo} esperando`} />
        <Resumo
          titulo="Fora do prazo"
          valor={String(atrasados.length)}
          detalhe={atrasados.length ? `#${atrasados[0].numero} precisa de +${formatarTempo(atrasados[0].falta)}` : "tudo no prazo"}
          alerta={atrasados.length > 0}
        />
      </section>

      <section className="rounded-xl bg-superficie">
        <TituloBloco>
          Linha do tempo
          <span className="font-medium tracking-normal text-cinza/60 normal-case max-md:hidden">barra = impressão · risco = data de entrega</span>
        </TituloBloco>
        <div className="grid grid-cols-[88px_1fr] gap-x-3 px-4 pt-3 pb-4 md:grid-cols-[190px_1fr]">
          <span />
          <div className="grid" style={{ gridTemplateColumns: `repeat(${nDias}, minmax(0, 1fr))` }}>
            {Array.from({ length: nDias }, (_, i) => {
              const dia = somarDias(hoje, i);
              return (
                <span key={dia} className={`truncate pb-1.5 pl-1 text-[10px] font-bold tracking-wide uppercase md:text-[11px] ${i === 0 ? "text-roxo" : "text-cinza/60"}`}>
                  <span className="max-md:hidden">{semana(dia)} </span>
                  {dia.slice(8)}
                </span>
              );
            })}
          </div>
          {fila.map((p) => {
            const prazo = p.data_entrega ? Math.max(0, diasEntre(hoje, p.data_entrega) + 1) * porDia : null;
            return (
              <div key={p.id} className="contents">
                <Link href={`/pedidos/${p.id}`} className="truncate py-3 text-[13px] font-semibold hover:text-roxo">
                  <span className="text-cinza/60">#{p.numero}</span> {p.cliente}
                </Link>
                <div
                  className="relative h-11"
                  style={{ backgroundImage: "linear-gradient(90deg, var(--color-zinc-100) 1px, transparent 1px)", backgroundSize: `${100 / nDias}% 100%` }}
                >
                  <div
                    className={`absolute top-3 flex h-5 items-center overflow-hidden rounded px-2 text-[11px] font-bold whitespace-nowrap ${
                      p.naoDaTempo ? "bg-cinza text-cinza-claro" : p.status === "produzindo" ? "bg-roxo text-white" : "bg-amber-400 text-white"
                    }`}
                    style={{ left: pct(p.inicio), width: `max(4px, ${pct(p.fim - p.inicio)})` }}
                    title={formatarTempo(p.minutos)}
                  >
                    {formatarTempo(p.minutos)}
                  </div>
                  {prazo !== null && prazo <= escala && (
                    <>
                      <div className={`absolute top-1 bottom-1 w-0.5 ${p.naoDaTempo ? "bg-roxo" : "bg-cinza/60"}`} style={{ left: pct(prazo) }} />
                      <span
                        className={`absolute top-0 -ml-1 -translate-x-full text-[10px] font-bold ${p.naoDaTempo ? "text-roxo" : "text-cinza/75"}`}
                        style={{ left: pct(prazo) }}
                      >
                        {formatarData(p.data_entrega)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl bg-superficie pb-1">
        <TituloBloco>Ordem de impressão</TituloBloco>
        <ol>
          {fila.map((p, n) => {
            const st = infoStatus(p.status);
            const foto = p.itens.find((i) => i.foto_url)?.foto_url;
            const links = p.itens.map((i) => ({ d: i.descricao, url: linkSeguro(i.link_modelo) })).filter((l) => l.url);
            return (
              <li key={p.id} className={`flex flex-wrap items-center gap-x-3.5 gap-y-2 px-4 py-3.5 md:flex-nowrap ${p.naoDaTempo ? "bg-roxo-claro/60" : ""}`}>
                <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${n === 0 ? "bg-roxo text-white" : "bg-zinc-100"}`}>{n + 1}</span>
                {foto ? (
                  <a href={foto} target="_blank" rel="noopener noreferrer" className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={foto} alt={`Foto do pedido #${p.numero}`} loading="lazy" className="size-13 rounded-md object-cover" />
                  </a>
                ) : (
                  <span className="grid size-13 shrink-0 place-items-center rounded-md bg-zinc-50 text-cinza/50" aria-hidden>
                    <ImageIcon className="size-5" strokeWidth={1.8} />
                  </span>
                )}
                <Link href={`/pedidos/${p.id}`} className="min-w-0 flex-1 basis-40">
                  <span className="flex flex-wrap items-center gap-x-1.5 text-sm font-bold">
                    <span className="text-cinza/60">#{p.numero}</span> {p.cliente}
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${st.cor}`}>{st.rotulo}</span>
                  </span>
                  <span className="mt-0.5 block text-[13px] wrap-anywhere text-cinza/75">
                    {p.itens.map((i) => `${i.quantidade}× ${i.descricao}${i.cores ? ` (${i.cores})` : ""}`).join(" · ")}
                  </span>
                  <span className={`mt-0.5 block text-xs ${p.naoDaTempo ? "font-bold text-red-600" : "text-cinza/60"}`}>
                    {formatarTempo(p.minutos)} · {p.pronto === hoje ? "Pronto hoje" : "Pronto"} {formatarData(p.pronto)} ·{" "}
                    {p.data_entrega ? `entrega ${formatarData(p.data_entrega)}` : "sem data de entrega"}
                    {p.naoDaTempo && ": não dá tempo nesse ritmo"}
                  </span>
                  {p.semTempo && <span className="mt-0.5 block text-xs font-semibold text-amber-800">Preencha o tempo de impressão para a previsão ficar certa.</span>}
                </Link>
                <div className="ml-auto flex flex-wrap items-start justify-end gap-2">
                  {p.tempos.length > 1 && <Bandejas id={p.id} numero={p.numero} feitas={p.feitas} total={p.tempos.length} />}
                  {links.map((l) => (
                    <a
                      key={l.url}
                      href={l.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Abrir modelo de ${l.d}`}
                      className="grid size-11 place-items-center rounded-md bg-roxo-claro text-roxo"
                    >
                      <ExternalLink className="size-4" strokeWidth={2} aria-hidden />
                    </a>
                  ))}
                  <BotaoAvancar id={p.id} status={p.status} />
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function Resumo({ titulo, valor, detalhe, alerta }: { titulo: string; valor: string; detalhe: string; alerta?: boolean }) {
  return (
    <div className="min-w-0 rounded-lg bg-superficie px-4 py-3.5">
      <p className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase">{titulo}</p>
      <p className={`mt-1 truncate text-xl font-extrabold md:text-[22px] ${alerta ? "text-red-600" : ""}`}>{valor}</p>
      <p className={`truncate text-xs ${alerta ? "font-bold text-red-600" : "text-cinza/60"}`}>{detalhe}</p>
    </div>
  );
}
