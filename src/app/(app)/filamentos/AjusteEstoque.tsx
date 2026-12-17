"use client";

import { useActionState, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Icone } from "@/components/Icone";
import { AvisoErro, AvisoSalvo, BotaoSalvar, Campo, ariaErro, classeCampo } from "@/components/Campo";
import { ajustarEstoque } from "./actions";

export function AjusteEstoque({ id }: { id: string }) {
  const [estado, acao, salvando] = useActionState(ajustarEstoque, {});
  const [tipo, setTipo] = useState<"entrada" | "saida">("entrada");
  const gramasRef = useRef<HTMLInputElement>(null);
  const v = estado.valores;
  const erroGramas = estado.campos?.gramas;

  return (
    <form action={acao} noValidate className="space-y-3 rounded-lg border border-linha bg-superficie p-4 md:p-6">
      <h2 className="font-semibold">Ajustar estoque</h2>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="tipo" value={tipo} />

      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Tipo de ajuste">
        {(["entrada", "saida"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tipo === t}
            onClick={() => setTipo(t)}
            className={`flex min-h-11 items-center justify-center gap-1.5 rounded-md border text-sm font-medium ${
              tipo === t ? (t === "entrada" ? "border-green-700 bg-green-50 text-green-700" : "border-red-600 bg-red-50 text-red-700") : "border-zinc-300"
            }`}
          >
            <Icone i={t === "entrada" ? Plus : Minus} className="size-4" />
            {t === "entrada" ? "Entrada" : "Saída"}
          </button>
        ))}
      </div>

      <Campo nome="gramas" rotulo="Gramas" obrigatorio erro={erroGramas}>
        <div className="flex gap-2">
          <input
            ref={gramasRef}
            id="gramas"
            name="gramas"
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            placeholder="0"
            defaultValue={v?.gramas}
            className={classeCampo(erroGramas)}
            {...ariaErro("gramas", erroGramas)}
          />
          {tipo === "entrada" && (
            <button
              type="button"
              onClick={() => gramasRef.current && (gramasRef.current.value = "1000")}
              className="mt-1.5 rounded-md bg-roxo-claro px-3 text-sm font-medium whitespace-nowrap text-roxo"
            >
              1 rolo
            </button>
          )}
        </div>
      </Campo>

      <Campo nome="motivo" rotulo="Motivo">
        <input
          id="motivo"
          name="motivo"
          autoComplete="off"
          defaultValue={v?.motivo}
          placeholder={tipo === "entrada" ? "Ex.: compra de rolo" : "Ex.: falha, teste"}
          className={classeCampo()}
        />
      </Campo>

      <AvisoErro texto={estado.erro} />
      <div className="flex items-center gap-3">
        <BotaoSalvar salvando={salvando} rotulo="Aplicar" rotuloSalvando="Aplicando…" />
        {estado.ok && !salvando && <AvisoSalvo texto="Estoque atualizado" />}
      </div>
    </form>
  );
}
