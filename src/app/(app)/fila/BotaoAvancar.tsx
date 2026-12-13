"use client";

import { useState, useTransition } from "react";
import { moverPedido } from "../kanban/actions";

/** Começar a imprimir (aprovado → produzindo) ou terminar (produzindo → acabamento) */
export function BotaoAvancar({ id, status }: { id: string; status: string }) {
  const [ocupado, iniciar] = useTransition();
  const [erro, setErro] = useState("");
  const produzindo = status === "produzindo";
  return (
    <div className="shrink-0 text-right">
      <button
        type="button"
        disabled={ocupado}
        onClick={() =>
          iniciar(async () => {
            const r = await moverPedido(id, produzindo ? "acabamento" : "produzindo").catch(() => ({ erro: "Sem conexão." }));
            setErro(r.erro ?? "");
          })
        }
        className={`min-h-11 rounded-lg px-4 text-sm font-semibold disabled:opacity-60 ${produzindo ? "bg-roxo text-white hover:bg-roxo-escuro" : "border border-roxo text-roxo hover:bg-roxo-claro"}`}
      >
        {ocupado ? "..." : produzindo ? "Já imprimiu" : "Começar"}
      </button>
      {erro && <p role="alert" className="mt-1 text-xs text-red-600">{erro}</p>}
    </div>
  );
}
