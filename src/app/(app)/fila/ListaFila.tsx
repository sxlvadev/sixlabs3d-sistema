import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { formatarTempo } from "@/lib/custos";
import { formatarData, linkSeguro } from "../pedidos/tipos";
import { BotaoAvancar } from "./BotaoAvancar";

export type CardFila = {
  id: string;
  numero: number;
  cliente: string;
  status: string;
  data_entrega: string | null;
  minutos: number;
  pronto: string;
  naoDaTempo: boolean;
  /** algum item está sem tempo de impressão: a previsão fica otimista demais */
  semTempo: boolean;
  itens: { descricao: string; quantidade: number; cores: string; minutos: number; foto_url: string | null; link_modelo: string | null }[];
};

export function ListaFila({ fila, horasDia }: { fila: CardFila[]; horasDia: number }) {
  if (!fila.length)
    return <p className="rounded-lg border border-linha bg-superficie p-8 text-center text-sm text-cinza/60">Nada para imprimir. Pedidos aprovados aparecem aqui.</p>;

  const total = fila.reduce((s, p) => s + p.minutos, 0);
  const apertados = fila.filter((p) => p.naoDaTempo).length;

  return (
    <div className="space-y-3">
      <section className="rounded-lg border border-linha bg-superficie p-4">
        <p className="text-2xl font-bold text-roxo">{formatarTempo(total)}</p>
        <p className="text-sm text-cinza/70">
          de impressão em {fila.length} {fila.length === 1 ? "pedido" : "pedidos"}. Termina por volta de <b>{formatarData(fila[fila.length - 1].pronto)}</b>.
        </p>
        <p className="mt-1 text-xs text-cinza/60">
          Contando {horasDia.toLocaleString("pt-BR")}h de impressora por dia.{" "}
          <Link href="/configuracoes" className="font-semibold text-roxo">
            Mudar
          </Link>
        </p>
        {apertados > 0 && (
          <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            {apertados === 1 ? "1 pedido não fica pronto" : `${apertados} pedidos não ficam prontos`} no prazo nesse ritmo.
          </p>
        )}
      </section>

      <ol className="space-y-2">
        {fila.map((p, n) => (
          <li key={p.id} className={`rounded-lg border bg-superficie p-3 ${p.naoDaTempo ? "border-red-300" : "border-linha"}`}>
            <div className="flex items-center gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-zinc-100 text-xs font-bold">{n + 1}</span>
              <Link href={`/pedidos/${p.id}`} className="min-w-0 flex-1 py-1">
                <span className="block truncate font-semibold">
                  <span className="text-xs text-cinza/50">#{p.numero}</span> {p.cliente}
                </span>
                <span className="block text-xs text-cinza/60">
                  {p.status === "produzindo" ? "Produzindo" : "Aprovado"} · {formatarTempo(p.minutos)}
                </span>
              </Link>
              <BotaoAvancar id={p.id} status={p.status} />
            </div>

            <ul className="mt-2 space-y-1.5">
              {p.itens.map((i, k) => {
                const link = linkSeguro(i.link_modelo);
                return (
                  <li key={k} className="flex items-center gap-2 text-sm">
                    {i.foto_url && (
                      <a href={i.foto_url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={i.foto_url} alt={`Foto: ${i.descricao}`} loading="lazy" className="size-12 rounded-md border border-linha object-cover" />
                      </a>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block wrap-anywhere">
                        {i.quantidade}× {i.descricao}
                      </span>
                      <span className="block text-xs text-cinza/60">{[i.minutos ? formatarTempo(i.minutos) : "sem tempo", i.cores].filter(Boolean).join(" · ")}</span>
                    </span>
                    {link && (
                      <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Abrir modelo de ${i.descricao}`} className="grid size-11 shrink-0 place-items-center rounded-lg bg-roxo-claro text-roxo">
                        <ExternalLink className="size-4" strokeWidth={2} aria-hidden />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="mt-2 border-t border-linha pt-2 text-xs">
              <p className={p.naoDaTempo ? "font-semibold text-red-600" : "text-cinza/60"}>
                Impresso até {formatarData(p.pronto)} · {p.data_entrega ? `entrega ${formatarData(p.data_entrega)}` : "sem data de entrega"}
              </p>
              {p.semTempo && <p className="font-semibold text-amber-800">Preencha o tempo de impressão para a previsão ficar certa.</p>}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
