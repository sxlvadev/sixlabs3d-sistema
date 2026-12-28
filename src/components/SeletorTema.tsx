"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

type Tema = "sistema" | "claro" | "escuro";
const OPCOES: { valor: Tema; rotulo: string }[] = [
  { valor: "claro", rotulo: "Claro" },
  { valor: "escuro", rotulo: "Escuro" },
  { valor: "sistema", rotulo: "Sistema" },
];

const ehEscuro = (tema: Tema) => tema === "escuro" || (tema === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);

/** Aplica o tema no <html>. O mesmo cálculo roda antes da pintura em SCRIPT_TEMA (layout raiz). */
function aplicar(tema: Tema) {
  document.documentElement.classList.toggle("dark", ehEscuro(tema));
}

let atual: ViewTransition | undefined;

/** O tema novo se espalha em círculo a partir do botão (animação "espalhar" no globals.css) */
function espalhar(botao: HTMLElement, trocar: () => void) {
  const { left, top, width, height } = botao.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  const raiz = document.documentElement.style;
  raiz.setProperty("--tema-x", `${x}px`);
  raiz.setProperty("--tema-y", `${y}px`);
  raiz.setProperty("--tema-raio", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  document.documentElement.classList.add("trocando-tema");
  const t = document.startViewTransition(trocar);
  atual = t;
  // num clique duplo a troca anterior termina antes: só a última tira a marca
  t.finished.finally(() => atual === t && document.documentElement.classList.remove("trocando-tema"));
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

  function escolher(t: Tema, botao: HTMLElement) {
    localStorage.setItem("tema", t);
    const trocar = () => {
      flushSync(() => setTema(t));
      aplicar(t);
    };
    const muda = ehEscuro(t) !== document.documentElement.classList.contains("dark");
    // navegador antigo ou "reduzir movimento": troca direto
    if (muda && "startViewTransition" in document && !matchMedia("(prefers-reduced-motion: reduce)").matches) espalhar(botao, trocar);
    else trocar();
  }

  return (
    <div role="radiogroup" aria-label="Tema" className={`grid grid-cols-3 gap-0.5 rounded-lg p-[3px] ${className}`}>
      {OPCOES.map(({ valor, rotulo }) => (
        <button
          key={valor}
          type="button"
          role="radio"
          aria-checked={tema === valor}
          onClick={(e) => escolher(valor, e.currentTarget)}
          title={rotulo}
          className={`flex min-h-8 items-center justify-center rounded-md text-xs font-semibold ${
            tema === valor ? "bg-roxo-claro text-roxo" : "text-cinza/60 hover:text-cinza"
          }`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  );
}
