"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Banknote, ClipboardList, Mail, MessageSquare, X } from "lucide-react";
import { Icone } from "@/components/Icone";
import { excluirNota, salvarNota } from "../actions";
import type { Evento } from "./ficha";

const FILTROS = [
  { valor: "tudo", rotulo: "Tudo" },
  { valor: "pedido", rotulo: "Pedidos" },
  { valor: "pagamento", rotulo: "Pagamentos" },
  { valor: "email", rotulo: "E-mails" },
  { valor: "nota", rotulo: "Notas" },
] as const;
const ICONE = { pedido: ClipboardList, pagamento: Banknote, nota: MessageSquare, email: Mail };

export function Historico({ cliente, eventos }: { cliente: string; eventos: Evento[] }) {
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["valor"]>("tudo");
  const [texto, setTexto] = useState("");
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();

  const rodar = (acao: () => Promise<{ erro?: string }>, aoTerminar: () => void) =>
    iniciar(async () => {
      const r = await acao().catch(() => ({ erro: "Sem conexão. Tente de novo." }));
      setErro(r.erro ?? "");
      if (!r.erro) aoTerminar();
    });

  const visiveis = eventos.filter((e) => filtro === "tudo" || e.tipo === filtro);
  return (
    <section className="min-w-0 space-y-3 rounded-xl bg-superficie p-4 md:px-[18px] lg:order-first">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase">Histórico</h2>
        <div className="flex flex-wrap gap-1">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              onClick={() => setFiltro(f.valor)}
              aria-pressed={filtro === f.valor}
              className={`min-h-8 rounded-full px-2.5 text-xs font-bold ${filtro === f.valor ? "bg-roxo-claro text-roxo" : "text-cinza/75 hover:text-cinza"}`}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          rodar(
            () => salvarNota(cliente, texto),
            () => setTexto(""),
          );
        }}
        className="flex gap-2"
      >
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={1000}
          placeholder="Escrever uma nota sobre o cliente"
          aria-label="Nova nota"
          className="min-h-11 min-w-0 flex-1 rounded-lg bg-zinc-100 px-3 text-base outline-none focus:ring-2 focus:ring-roxo/40 md:text-[15px]"
        />
        {texto.trim() && (
          <button disabled={ocupado} className="min-h-11 rounded-md bg-roxo px-4 text-sm font-bold text-white hover:bg-roxo-escuro disabled:opacity-60">
            Salvar
          </button>
        )}
      </form>
      {erro && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </p>
      )}

      {visiveis.length === 0 && <p className="py-4 text-center text-sm text-cinza/60">Nada por aqui ainda.</p>}
      <ol>
        {visiveis.map((e) => {
          const corpo = (
            <>
              <span className="flex justify-between gap-2">
                <b className="min-w-0 text-sm wrap-break-word">{e.titulo}</b>
                <span className="text-xs font-semibold whitespace-nowrap text-cinza/60">{e.quando}</span>
              </span>
              <span className="mt-0.5 block text-xs text-cinza/75">{e.detalhe}</span>
            </>
          );
          return (
            <li key={e.chave} className="flex items-start gap-3 py-2.5">
              <span className={`grid size-8 shrink-0 place-items-center rounded-full ${e.tipo === "pagamento" ? "bg-roxo-claro text-roxo" : "bg-zinc-100"}`}>
                <Icone i={ICONE[e.tipo]} className="size-[15px]" />
              </span>
              {e.href ? (
                <Link href={e.href} className="block min-w-0 flex-1 hover:brightness-[1.08]">
                  {corpo}
                </Link>
              ) : (
                <div className="min-w-0 flex-1">{corpo}</div>
              )}
              {e.nota &&
                (excluindo === e.nota ? (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() =>
                      rodar(
                        () => excluirNota(e.nota!, cliente),
                        () => setExcluindo(null),
                      )
                    }
                    className="min-h-10 rounded-md bg-red-600 px-3 text-xs font-semibold text-white"
                  >
                    Excluir?
                  </button>
                ) : (
                  <button type="button" onClick={() => setExcluindo(e.nota!)} aria-label="Excluir nota" className="-my-1 -mr-2 grid size-10 place-items-center text-cinza/60 hover:text-red-600">
                    <X className="size-4" aria-hidden />
                  </button>
                ))}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
