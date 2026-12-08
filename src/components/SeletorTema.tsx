"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Tema = "sistema" | "claro" | "escuro";
const OPCOES: { valor: Tema; rotulo: string; Icone: typeof Sun }[] = [
  { valor: "claro", rotulo: "Claro", Icone: Sun },
  { valor: "escuro", rotulo: "Escuro", Icone: Moon },
  { valor: "sistema", rotulo: "Sistema", Icone: Monitor },
];

/** Aplica o tema no <html>. O mesmo cálculo roda antes da pintura em SCRIPT_TEMA (layout raiz). */
function aplicar(tema: Tema) {
  const escuro = tema === "escuro" || (tema === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", escuro);
}

export const SCRIPT_TEMA = `try{var t=localStorage.getItem("tema")||"sistema";if(t==="escuro"||(t==="sistema"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

/** Controle segmentado Claro / Escuro / Sistema */
export function SeletorTema({ className = "" }: { className?: string }) {
  const [tema, setTema] = useState<Tema | null>(null);

  useEffect(() => {
    // lê a escolha salva depois de montar (no servidor não existe localStorage)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTema((localStorage.getItem("tema") as Tema) || "sistema");
  }, []);

  useEffect(() => {
    if (tema !== "sistema") return;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    const mudou = () => aplicar("sistema");
    mq.addEventListener("change", mudou);
    return () => mq.removeEventListener("change", mudou);
  }, [tema]);

  function escolher(t: Tema) {
    setTema(t);
    localStorage.setItem("tema", t);
    aplicar(t);
  }

  return (
    <div role="radiogroup" aria-label="Tema" className={`grid grid-cols-3 gap-1 rounded-md border border-linha bg-cinza-claro p-1 ${className}`}>
      {OPCOES.map(({ valor, rotulo, Icone }) => (
        <button
          key={valor}
          type="button"
          role="radio"
          aria-checked={tema === valor}
          onClick={() => escolher(valor)}
          title={rotulo}
          className={`flex min-h-9 items-center justify-center gap-1.5 rounded text-xs font-medium ${
            tema === valor ? "bg-superficie text-cinza shadow-sm" : "text-cinza/60 hover:text-cinza"
          }`}
        >
          <Icone className="size-3.5" strokeWidth={2} aria-hidden />
          {rotulo}
        </button>
      ))}
    </div>
  );
}
