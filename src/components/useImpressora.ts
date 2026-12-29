"use client";

import { useEffect, useState } from "react";
import { statusImpressora } from "@/app/(app)/impressora/actions";
import type { StatusImpressora } from "@/lib/impressora";

export const ESTADOS: Record<string, { rotulo: string; cor: string }> = {
  RUNNING: { rotulo: "Imprimindo", cor: "bg-roxo-claro text-roxo" },
  PREPARE: { rotulo: "Preparando", cor: "bg-roxo-claro text-roxo" },
  SLICING: { rotulo: "Preparando", cor: "bg-roxo-claro text-roxo" },
  PAUSE: { rotulo: "Pausada", cor: "bg-zinc-100 text-cinza" },
  FINISH: { rotulo: "Concluída", cor: "bg-roxo text-white" },
  FAILED: { rotulo: "Falhou", cor: "bg-red-100 text-red-700" },
  IDLE: { rotulo: "Parada", cor: "bg-zinc-100 text-cinza/70" },
};
export const infoEstado = (e: string) => ESTADOS[e] ?? { rotulo: e, cor: "bg-zinc-100 text-cinza/70" };
export const estaImprimindo = (e: string) => ["RUNNING", "PAUSE", "PREPARE", "SLICING"].includes(e);

/** Status da impressora a cada 30 s; null = ainda conectando */
export function useImpressora() {
  const [s, setS] = useState<StatusImpressora | null>(null);

  useEffect(() => {
    let vivo = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ler = async () => {
      clearTimeout(timer);
      try {
        const r = await statusImpressora();
        if (vivo) setS(r);
      } catch {
        if (vivo) setS({ online: false });
      }
      // com a aba escondida, para de consultar; volta quando ela reaparece
      if (vivo && document.visibilityState === "visible") timer = setTimeout(ler, 30000);
    };
    const aoVoltar = () => document.visibilityState === "visible" && ler();
    ler();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, []);

  return s;
}
