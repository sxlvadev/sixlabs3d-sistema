"use client";

import { useEffect, useState } from "react";
import { statusImpressora } from "@/app/(app)/impressora/actions";
import type { StatusImpressora } from "@/lib/impressora";

const ESTADOS: Record<string, { rotulo: string; cor: string }> = {
  RUNNING: { rotulo: "Imprimindo", cor: "bg-roxo/10 text-roxo" },
  PREPARE: { rotulo: "Preparando", cor: "bg-amber-100 text-amber-800" },
  SLICING: { rotulo: "Preparando", cor: "bg-amber-100 text-amber-800" },
  PAUSE: { rotulo: "Pausada", cor: "bg-amber-100 text-amber-800" },
  FINISH: { rotulo: "Concluída", cor: "bg-green-100 text-green-800" },
  FAILED: { rotulo: "Falhou", cor: "bg-red-100 text-red-700" },
  IDLE: { rotulo: "Parada", cor: "bg-zinc-100 text-cinza/70" },
};

function tempo(min: number) {
  const h = Math.floor(min / 60);
  return h ? `${h}h ${String(min % 60).padStart(2, "0")}min` : `${min} min`;
}

export default function CardImpressora() {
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

  const ativo = s?.online && ["RUNNING", "PAUSE", "PREPARE", "SLICING"].includes(s.estado);
  const st = s?.online ? (ESTADOS[s.estado] ?? { rotulo: s.estado, cor: "bg-zinc-100 text-cinza/70" }) : null;

  return (
    <section className="overflow-hidden rounded-lg border border-linha bg-superficie">
      <h2 className="flex items-center justify-between border-b border-linha px-3 py-2 text-xs font-bold uppercase tracking-wide text-cinza/70">
        Impressora agora
        {st && <span className={`rounded-full px-2 py-0.5 text-[10px] normal-case tracking-normal ${st.cor}`}>{st.rotulo}</span>}
      </h2>
      <div className="px-3 py-3 text-sm">
        {!s ? (
          <p className="text-cinza/50">Conectando à impressora...</p>
        ) : !s.online ? (
          <p className="text-cinza/50">{s.erro ?? "Sem sinal da impressora (desligada ou sem internet)."}</p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 truncate font-semibold">{s.arquivo || "Nenhum arquivo"}</p>
              {(ativo || s.estado === "FINISH") && <b className="tabular-nums text-roxo">{s.progresso}%</b>}
            </div>
            {ativo && (
              <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                <div className="h-full rounded-full bg-roxo transition-[width] duration-500" style={{ width: `${s.progresso}%` }} />
              </div>
            )}
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-cinza/60">
              {ativo && <span>Falta {tempo(s.restanteMin)}</span>}
              {s.totalCamadas > 0 && <span>Camada {s.camada}/{s.totalCamadas}</span>}
              <span>Bico {s.bico}°C</span>
              <span>Mesa {s.mesa}°C</span>
            </p>
            {s.erro !== 0 && <p className="text-xs font-semibold text-red-600">Erro na impressora (código {s.erro.toString(16).toUpperCase()}) — veja no app Bambu.</p>}
          </div>
        )}
      </div>
    </section>
  );
}
