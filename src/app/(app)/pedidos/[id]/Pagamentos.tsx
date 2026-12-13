"use client";

import { useState, useTransition } from "react";
import { reais } from "@/lib/format";
import { FORMAS, faltaReceber, type Forma, type Pagamento } from "../pagamentos";
import { formatarData } from "../tipos";
import { excluirPagamento, registrarPagamento } from "./pagamentos-actions";

const campo =
  "mt-1 min-h-11 w-full min-w-0 appearance-none rounded-lg border border-zinc-300 bg-superficie px-3 py-2 text-base outline-none focus:border-roxo md:text-sm";
const texto = (v: number) => v.toFixed(2).replace(".", ",");

/** Pagamentos do pedido. Gravam na hora, sem depender do "Salvar pedido". `total` é o do pedido já salvo. */
export function Pagamentos({ pedido, total, pagamentos, hoje }: { pedido: string; total: number; pagamentos: Pagamento[]; hoje: string }) {
  const pago = pagamentos.reduce((s, p) => s + p.valor, 0);
  const falta = faltaReceber(total, pago);
  const aMais = faltaReceber(pago, total);

  const [aberto, setAberto] = useState(false);
  const [valor, setValor] = useState("");
  const [forma, setForma] = useState<Forma>("pix");
  const [data, setData] = useState(hoje);
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();

  function abrir() {
    setValor(texto(falta));
    setForma("pix");
    setData(hoje);
    setErro("");
    setAberto(true);
  }

  const rodar = (acao: () => Promise<{ erro?: string }>, aoTerminar: () => void) =>
    iniciar(async () => {
      const r = await acao().catch(() => ({ erro: "Sem conexão. Tente de novo." }));
      setErro(r.erro ?? "");
      if (!r.erro) aoTerminar();
    });

  // "1.234,50" e "1234.50" são aceitos
  const numero = Number(valor.includes(",") ? valor.replace(/\./g, "").replace(",", ".") : valor);

  return (
    <section className="space-y-3 rounded-lg border border-linha bg-superficie p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xs font-bold uppercase tracking-wide text-cinza/70">Pagamento</h2>
          <p className={`text-lg font-bold ${falta > 0 ? "" : "text-green-700"}`}>
            {falta > 0 ? `Falta ${reais(falta)}` : total > 0 ? "Pago" : "Nada a receber"}
          </p>
          <p className="text-xs text-cinza/60">
            Recebido {reais(pago)} de {reais(total)}
            {aMais > 0 && ` · ${reais(aMais)} a mais`}
          </p>
        </div>
        {!aberto && falta > 0 && (
          <button type="button" onClick={abrir} className="min-h-11 shrink-0 rounded-lg bg-roxo px-4 text-sm font-semibold text-white hover:bg-roxo-escuro">
            Registrar
          </button>
        )}
      </div>

      {aberto && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            rodar(
              () => registrarPagamento({ pedido, valor: numero, forma, pago_em: data }),
              () => setAberto(false),
            );
          }}
          className="space-y-3 border-t border-linha pt-3"
        >
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setValor(texto(falta))} className="min-h-10 rounded-md border border-linha px-3 text-sm">
              Tudo · {reais(falta)}
            </button>
            {pago === 0 && (
              <button type="button" onClick={() => setValor(texto(total / 2))} className="min-h-10 rounded-md border border-linha px-3 text-sm">
                Sinal 50% · {reais(total / 2)}
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block min-w-0 text-sm font-medium">
              Valor (R$)
              <input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} className={campo} />
            </label>
            <label className="block min-w-0 text-sm font-medium">
              Data
              <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={campo} />
            </label>
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Forma</legend>
            <div className="mt-1 grid grid-cols-4 gap-2">
              {FORMAS.map((f) => (
                <label key={f.valor} className="cursor-pointer">
                  <input type="radio" name="forma-pagamento" checked={forma === f.valor} onChange={() => setForma(f.valor)} className="peer sr-only" />
                  <span className="grid min-h-10 place-items-center rounded-lg border border-zinc-300 text-xs font-medium peer-checked:border-roxo peer-checked:bg-roxo-claro peer-checked:text-roxo peer-focus-visible:outline-2 peer-focus-visible:outline-roxo">
                    {f.rotulo}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex gap-2">
            <button disabled={ocupado || !(numero > 0)} className="min-h-11 flex-1 rounded-lg bg-roxo px-4 text-sm font-semibold text-white hover:bg-roxo-escuro disabled:opacity-50">
              {ocupado ? "Registrando..." : "Registrar pagamento"}
            </button>
            <button type="button" onClick={() => setAberto(false)} className="min-h-11 rounded-lg border border-zinc-300 px-4 text-sm font-medium">
              Cancelar
            </button>
          </div>
        </form>
      )}

      {pagamentos.length > 0 && (
        <ul className="divide-y divide-zinc-100 border-t border-linha text-sm">
          {pagamentos.map((p) => (
            <li key={p.id} className="flex min-h-11 items-center gap-3">
              <span className="text-cinza/60">{formatarData(p.pago_em)}</span>
              <span className="flex-1">{FORMAS.find((f) => f.valor === p.forma)?.rotulo}</span>
              <b>{reais(p.valor)}</b>
              {excluindo === p.id ? (
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() =>
                    rodar(
                      () => excluirPagamento(p.id, pedido),
                      () => setExcluindo(null),
                    )
                  }
                  className="min-h-10 rounded-md bg-red-600 px-3 text-xs font-semibold text-white"
                >
                  Excluir?
                </button>
              ) : (
                <button type="button" onClick={() => setExcluindo(p.id)} aria-label={`Excluir pagamento de ${reais(p.valor)}`} className="-mr-2 grid size-10 place-items-center text-red-500">
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {erro && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {erro}
        </p>
      )}
    </section>
  );
}
