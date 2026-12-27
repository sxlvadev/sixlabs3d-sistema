"use client";

import { useActionState, useState } from "react";
import { ajustarEstoque, type EstadoAjuste } from "./actions";
import { Pagou } from "./Pagou";

export function AjusteEstoque({ id, precoKg }: { id: string; precoKg: number }) {
  const [gramas, setGramas] = useState("");
  const [vez, setVez] = useState(0);
  const [estado, acao, salvando] = useActionState(async (anterior: EstadoAjuste, form: FormData) => {
    const r = await ajustarEstoque(anterior, form);
    if (r.ok) {
      setGramas("");
      setVez((v) => v + 1); // limpa "quem pagou" para a próxima
    }
    return r;
  }, {});
  const [tipo, setTipo] = useState<"entrada" | "saida">("entrada");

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
          value={gramas}
          onChange={(e) => setGramas(e.target.value)}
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
            onClick={() => setGramas("1000")}
            className="whitespace-nowrap rounded-lg bg-roxo-claro px-3 text-sm font-medium text-roxo"
          >
            1 rolo
          </button>
        )}
      </div>

      {tipo === "entrada" && <Pagou key={vez} sugestao={(precoKg * Number(gramas)) / 1000} />}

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
