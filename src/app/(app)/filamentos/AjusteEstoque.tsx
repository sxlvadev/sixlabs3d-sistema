"use client";

import { useActionState, useRef, useState } from "react";
import { ajustarEstoque } from "./actions";

export function AjusteEstoque({ id }: { id: string }) {
  const [estado, acao, salvando] = useActionState(ajustarEstoque, {});
  const [tipo, setTipo] = useState<"entrada" | "saida">("entrada");
  const gramasRef = useRef<HTMLInputElement>(null);

  return (
    <form action={acao} className="space-y-3 rounded-lg bg-superficie p-4 md:p-6 border border-linha">
      <h2 className="font-semibold">Ajustar estoque</h2>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="tipo" value={tipo} />

      <div className="grid grid-cols-2 gap-2">
        {(["entrada", "saida"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTipo(t)}
            className={`rounded-lg border py-2.5 text-sm font-medium ${
              tipo === t
                ? t === "entrada"
                  ? "border-green-600 bg-green-50 text-green-700"
                  : "border-red-600 bg-red-50 text-red-700"
                : "border-zinc-300"
            }`}
          >
            {t === "entrada" ? "+ Entrada" : "− Saída"}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          ref={gramasRef}
          name="gramas"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          placeholder="Gramas"
          required
          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-roxo"
        />
        {tipo === "entrada" && (
          <button
            type="button"
            onClick={() => gramasRef.current && (gramasRef.current.value = "1000")}
            className="whitespace-nowrap rounded-lg bg-roxo-claro px-3 text-sm font-medium text-roxo"
          >
            1 rolo
          </button>
        )}
      </div>

      <input
        name="motivo"
        placeholder={tipo === "entrada" ? "Motivo (ex.: compra de rolo)" : "Motivo (ex.: falha, teste)"}
        className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-roxo"
      />

      <div className="flex items-center gap-3">
        <button disabled={salvando} className="rounded-lg bg-cinza px-6 py-2.5 font-semibold text-superficie disabled:opacity-60">
          {salvando ? "Aplicando..." : "Aplicar"}
        </button>
        {estado.ok && !salvando && <span className="text-sm text-green-700">✓ Estoque atualizado</span>}
        {estado.erro && <span className="text-sm text-red-700">{estado.erro}</span>}
      </div>
    </form>
  );
}
