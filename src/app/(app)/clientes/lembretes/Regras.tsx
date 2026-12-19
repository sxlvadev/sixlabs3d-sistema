"use client";

import { useOptimistic, useState, useTransition } from "react";
import { mudarRegra } from "./actions";
import { REGRAS, type Regra } from "./lembretes";

export function Regras({ regras }: { regras: Record<Regra, boolean> }) {
  const [atual, mudar] = useOptimistic(regras, (r, chave: Regra) => ({ ...r, [chave]: !r[chave] }));
  const [erro, setErro] = useState("");
  const [, iniciar] = useTransition();
  return (
    <section className="rounded-xl bg-superficie p-4 md:px-[18px]">
      <h2 className="mb-1.5 text-[11px] font-bold tracking-wider text-cinza/75 uppercase">Lembretes automáticos</h2>
      {REGRAS.map((r) => (
        <button
          key={r.chave}
          type="button"
          role="switch"
          aria-checked={atual[r.chave]}
          onClick={() =>
            iniciar(async () => {
              mudar(r.chave);
              const res = await mudarRegra(r.chave, !atual[r.chave]).catch(() => ({ erro: "Sem conexão. Tente de novo." }));
              setErro(res.erro ?? "");
            })
          }
          className="flex w-full items-center gap-3 py-2 text-left"
        >
          <span className="flex-1 text-[13px] leading-snug">
            <b className="block">{r.quando}</b>
            <span className="text-cinza/75">{r.entao}</span>
          </span>
          <span aria-hidden className={`flex h-6 w-10 shrink-0 items-center rounded-full px-[3px] ${atual[r.chave] ? "justify-end bg-roxo" : "bg-zinc-200"}`}>
            <span className="size-[18px] rounded-full bg-white" />
          </span>
        </button>
      ))}
      {erro && (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {erro}
        </p>
      )}
    </section>
  );
}
