"use client";

import { useState } from "react";
import { PAGOU, type Pagou as Opcao } from "./tipos";

/** De onde saiu o dinheiro da compra. O valor já vem calculado (preço/kg × gramas) e pode ser trocado. */
export function Pagou({ sugestao }: { sugestao: number }) {
  const [pagou, setPagou] = useState<Opcao | null>(null);
  const [valor, setValor] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="text-sm font-medium">Quem pagou? *</legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          {PAGOU.map((o) => (
            <label key={o.valor} className="cursor-pointer">
              <input type="radio" name="pagou" value={o.valor} required onChange={() => setPagou(o.valor)} className="peer sr-only" />
              <span className="grid min-h-11 place-items-center rounded-lg border border-zinc-300 px-1 text-center text-xs font-semibold text-cinza/75 peer-checked:border-roxo peer-checked:bg-roxo-claro peer-checked:text-roxo peer-focus-visible:outline-2 peer-focus-visible:outline-roxo">
                {o.rotulo}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {pagou && pagou !== "nao" && (
        <label className="block text-sm font-medium">
          Valor pago (R$), com frete *
          <input
            name="valor_pago"
            inputMode="decimal"
            required
            value={valor ?? (sugestao > 0 ? sugestao.toFixed(2).replace(".", ",") : "")}
            onChange={(e) => setValor(e.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-superficie px-3 py-2.5 outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20"
          />
          <span className="text-xs font-normal text-cinza/60">{pagou === "caixa" ? "Sai do saldo do Caixa." : "Fica anotado no Caixa, sem mexer no saldo."}</span>
        </label>
      )}
    </div>
  );
}
