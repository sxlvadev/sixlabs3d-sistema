"use client";

import { useState } from "react";
import { MODELOS, type Modelo } from "../mensagens";

const CAMPO: Record<string, string> = { cliente: "nome do cliente", numero: "#pedido", itens: "peças", valor: "valor", falta: "quanto falta" };

/** Mostra os textos prontos; o que aparece em roxo é trocado pelos dados do pedido */
export function Mensagens() {
  const [sel, setSel] = useState<Modelo>("retomar");
  // partes ímpares do split são os campos
  const partes = MODELOS[sel].texto.replace(/[[\]]/g, "").split(/\{(\w+)\}/);
  return (
    <section className="space-y-2.5 rounded-xl bg-superficie p-4 md:px-[18px]">
      <h2 className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase">Mensagens prontas</h2>
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(MODELOS) as Modelo[])
          .filter((m) => m !== "livre")
          .map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSel(m)}
              aria-pressed={m === sel}
              className={`min-h-9 rounded-full px-3 text-xs font-bold ${m === sel ? "bg-roxo text-white" : "bg-zinc-100"}`}
            >
              {MODELOS[m].rotulo}
            </button>
          ))}
      </div>
      <p className="rounded-[10px] bg-zinc-50 p-3.5 text-sm leading-relaxed">
        {partes.map((t, i) =>
          i % 2 ? (
            <b key={i} className="text-roxo">
              {CAMPO[t]}
            </b>
          ) : (
            t
          ),
        )}
      </p>
      <p className="text-xs text-cinza/60">As partes em roxo são preenchidas com os dados do pedido. O WhatsApp abre com o texto pronto, é só enviar.</p>
    </section>
  );
}
