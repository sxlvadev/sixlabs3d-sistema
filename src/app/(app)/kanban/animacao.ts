import { useLayoutEffect, useRef } from "react";
import { defaultDropAnimationSideEffects, type DropAnimation } from "@dnd-kit/core";

const CURVA = "cubic-bezier(0.2, 0.8, 0.2, 1)";
export const DURACAO_SOLTAR = 260;

export const semMovimento = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Ao soltar: o card desliza até o lugar novo e se endireita no caminho */
export const SOLTAR: DropAnimation = {
  duration: DURACAO_SOLTAR,
  easing: CURVA,
  sideEffects: (args) => {
    args.dragOverlay.node.querySelector(".levantado")?.animate([{}, { transform: "none", boxShadow: "none" }], { duration: DURACAO_SOLTAR, easing: CURVA, fill: "forwards" });
    return defaultDropAnimationSideEffects({ styles: { active: { opacity: "0" } } })(args);
  },
};

const posicoes = () => new Map([...document.querySelectorAll<HTMLElement>("[data-card]")].map((el) => [el.dataset.card!, el.getBoundingClientRect()]));

/** Os cards que mudam de lugar deslizam em vez de pular. Chamar `fotografar` antes de mudar a lista. */
export function useDeslizar(cards: unknown) {
  const antes = useRef<Map<string, DOMRect> | null>(null);
  useLayoutEffect(() => {
    const de = antes.current;
    antes.current = null;
    if (!de) return;
    const para = posicoes();
    for (const el of document.querySelectorAll<HTMLElement>("[data-card]")) {
      const a = de.get(el.dataset.card!);
      const b = para.get(el.dataset.card!)!;
      if (a && (a.left !== b.left || a.top !== b.top))
        el.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }], { duration: DURACAO_SOLTAR, easing: CURVA });
    }
  }, [cards]);
  /** `menos`: card solto pelo dedo ou mouse, que já tem a própria animação */
  return (menos?: string) => {
    if (semMovimento()) return;
    antes.current = posicoes();
    if (menos) antes.current.delete(menos);
  };
}
