"use client";

import { useState } from "react";
import { escreverTempo, lerTempo } from "@/lib/tempo";

/**
 * Campo de tempo que aceita "1,21" (1h21), "1h21", "31min", "0,31" ou só minutos.
 * Mostra embaixo como entendeu. Com `name`, manda os minutos num input escondido.
 */
export function CampoTempo({
  minutos,
  onMinutos,
  name,
  className,
  placeholder = "ex.: 1,21",
  rotulo,
}: {
  minutos: number;
  onMinutos?: (min: number) => void;
  name?: string;
  className?: string;
  placeholder?: string;
  rotulo: string;
}) {
  const [texto, setTexto] = useState(escreverTempo(minutos));
  const lido = lerTempo(texto);

  return (
    <span className="block">
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={texto}
        placeholder={placeholder}
        aria-label={rotulo}
        aria-invalid={lido == null}
        onChange={(e) => {
          setTexto(e.target.value);
          const v = lerTempo(e.target.value);
          if (v != null) onMinutos?.(v);
        }}
        onBlur={() => lido != null && setTexto(escreverTempo(lido))}
        className={`${className ?? ""} ${lido == null ? "border-red-400" : ""}`}
      />
      {name && <input type="hidden" name={name} value={lido ?? minutos} />}
      <span className={`mt-0.5 block text-[11px] ${lido == null ? "text-red-600" : "text-cinza/50"}`}>
        {lido == null ? "Não entendi. Use 1,21 ou 1h21 ou 31min" : texto.trim() && !/[hm]/i.test(texto) ? `= ${escreverTempo(lido) || "0min"}` : "\u00a0"}
      </span>
    </span>
  );
}
