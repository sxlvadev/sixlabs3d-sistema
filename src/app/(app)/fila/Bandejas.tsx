"use client";

import { Minus, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { ajustarBandejas } from "./actions";

/** Contagem de bandejas prontas, com correção à mão */
export function Bandejas({ id, numero, feitas, total }: { id: string; numero: number; feitas: number; total: number }) {
  const [ocupado, iniciar] = useTransition();
  const [erro, setErro] = useState("");
  const mudar = (n: number) =>
    iniciar(async () => {
      const r = await ajustarBandejas(id, n).catch(() => ({ erro: "Sem conexão." }));
      setErro(r.erro ?? "");
    });
  const botao = "grid size-11 place-items-center rounded-md bg-zinc-50 hover:bg-zinc-100 disabled:opacity-40";
  return (
    <div className="shrink-0">
      <div className="flex items-center gap-1" role="group" aria-label={`Bandejas prontas do pedido #${numero}`}>
        <button type="button" className={botao} disabled={ocupado || feitas <= 0} onClick={() => mudar(feitas - 1)} aria-label="Uma bandeja a menos">
          <Minus className="size-4" aria-hidden />
        </button>
        <span className="min-w-16 text-center text-xs leading-tight">
          <strong className="block text-sm">
            {feitas}/{total}
          </strong>
          bandejas
        </span>
        <button type="button" className={botao} disabled={ocupado || feitas >= total} onClick={() => mudar(feitas + 1)} aria-label="Uma bandeja a mais">
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
      {erro && <p role="alert" className="mt-1 text-xs text-red-600">{erro}</p>}
    </div>
  );
}
