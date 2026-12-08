"use client";

import { useActionState } from "react";
import { gruposConfig, type Configuracoes } from "@/lib/configuracoes";
import { salvarConfiguracoes } from "./actions";

export function FormConfiguracoes({ valores }: { valores: Configuracoes }) {
  const [estado, acao, salvando] = useActionState(salvarConfiguracoes, {});

  return (
    <form action={acao} className="space-y-4">
      {gruposConfig.map((grupo) => (
        <section key={grupo.titulo} className="rounded-lg bg-superficie p-4 md:p-6 border border-linha">
          <h2 className="mb-3 font-semibold">{grupo.titulo}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {grupo.campos.map((c) => (
              <label key={c.chave} className="block text-sm">
                <span className="font-medium">{c.rotulo}</span>
                <div className="mt-1 flex items-center rounded-lg border border-zinc-300 focus-within:border-roxo focus-within:ring-2 focus-within:ring-roxo/20">
                  <input
                    name={c.chave}
                    type="number"
                    inputMode="decimal"
                    step={c.passo}
                    min="0"
                    required
                    defaultValue={valores[c.chave]}
                    className="w-full rounded-lg px-3 py-2.5 outline-none"
                  />
                  <span className="pr-3 text-xs whitespace-nowrap text-cinza/60">{c.unidade}</span>
                </div>
                <span className="mt-1 block text-xs text-cinza/60">{c.ajuda}</span>
              </label>
            ))}
          </div>
        </section>
      ))}

      <div className="sticky bottom-20 flex items-center gap-3 md:bottom-4">
        <button
          disabled={salvando}
          className="rounded-lg bg-roxo px-6 py-3 font-semibold text-white shadow-lg transition hover:bg-roxo-escuro disabled:opacity-60"
        >
          {salvando ? "Salvando..." : "Salvar"}
        </button>
        {estado.ok && !salvando && (
          <span className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">✓ Salvo</span>
        )}
        {estado.erro && (
          <span className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</span>
        )}
      </div>
    </form>
  );
}
