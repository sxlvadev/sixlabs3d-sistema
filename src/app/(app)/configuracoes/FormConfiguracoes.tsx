"use client";

import { useActionState } from "react";
import { gruposConfig, type Configuracoes } from "@/lib/configuracoes";
import { AvisoErro, AvisoSalvo, BotaoSalvar, Campo, ariaErro, useFocoNoErro } from "@/components/Campo";
import { salvarConfiguracoes } from "./actions";

export function FormConfiguracoes({ valores }: { valores: Configuracoes }) {
  const [estado, acao, salvando] = useActionState(salvarConfiguracoes, {});
  const ref = useFocoNoErro(estado);
  const v = estado.valores;
  const e = estado.campos ?? {};

  return (
    <form ref={ref} action={acao} noValidate className="space-y-4">
      {gruposConfig.map((grupo) => (
        <section key={grupo.titulo} className="rounded-lg border border-linha bg-superficie p-4 md:p-6">
          <h2 className="mb-3 font-semibold">{grupo.titulo}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {grupo.campos.map((c) => {
              const erro = e[c.chave];
              return (
                <Campo key={c.chave} nome={c.chave} rotulo={c.rotulo} erro={erro} ajuda={c.ajuda}>
                  <div
                    className={`mt-1.5 flex items-center rounded-md border bg-superficie focus-within:border-roxo focus-within:ring-2 focus-within:ring-roxo/20 ${
                      erro ? "border-red-300" : "border-zinc-300"
                    }`}
                  >
                    <input
                      id={c.chave}
                      name={c.chave}
                      type="number"
                      inputMode="decimal"
                      step={c.passo}
                      min="0"
                      defaultValue={v?.[c.chave] ?? valores[c.chave]}
                      className="w-full min-w-0 rounded-md bg-transparent px-3 py-2.5 text-base outline-none"
                      {...ariaErro(c.chave, erro)}
                    />
                    <span className="pr-3 text-xs whitespace-nowrap text-cinza/60">{c.unidade}</span>
                  </div>
                </Campo>
              );
            })}
          </div>
        </section>
      ))}

      {/* barra fixa: no celular fica acima do menu de baixo */}
      <div className="sticky bottom-[calc(3.4rem+env(safe-area-inset-bottom))] z-10 -mx-4 space-y-2 border-t border-linha bg-cinza-claro px-4 py-2 md:bottom-0 md:mx-0 md:px-0 md:py-3">
        <AvisoErro texto={estado.erro} />
        <div className="flex items-center gap-3">
          <BotaoSalvar salvando={salvando} className="flex-1 md:flex-none" />
          {estado.ok && !salvando && <AvisoSalvo />}
        </div>
      </div>
    </form>
  );
}
