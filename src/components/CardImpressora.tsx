"use client";

import { TituloBloco } from "./Cabecalho";
import { estaImprimindo, infoEstado, useImpressora } from "./useImpressora";

function tempo(min: number) {
  const h = Math.floor(min / 60);
  return h ? `${h}h ${String(min % 60).padStart(2, "0")}min` : `${min} min`;
}

export default function CardImpressora() {
  const s = useImpressora();
  const ativo = s?.online && estaImprimindo(s.estado);
  const st = s?.online ? infoEstado(s.estado) : null;

  return (
    <section className="h-full overflow-hidden rounded-xl bg-superficie">
      <TituloBloco>
        Impressora agora
        {st && (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] tracking-normal normal-case ${st.cor}`}>
            {s?.online && s.estado === "RUNNING" && <span className="pulso size-[7px] rounded-full bg-roxo" />}
            {st.rotulo}
          </span>
        )}
      </TituloBloco>
      <div className="p-4 text-sm">
        {!s ? (
          <p className="text-cinza/60">Conectando à impressora...</p>
        ) : !s.online ? (
          <p className="text-cinza/60">{s.erro ?? "Sem sinal da impressora (desligada ou sem internet)."}</p>
        ) : (
          <>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-cinza/60">Bambu Lab X2D</p>
                <p className="mt-0.5 truncate text-[15px] font-bold">{s.arquivo || "Nenhum arquivo"}</p>
              </div>
              {(ativo || s.estado === "FINISH") && <p className="text-4xl leading-none font-extrabold text-roxo">{s.progresso}%</p>}
            </div>
            {ativo && (
              <div className="mt-3.5 h-3.5 overflow-hidden rounded bg-zinc-100" role="img" aria-label={`${s.progresso}% impresso`}>
                {/* listras finas = camadas da peça */}
                <div className="camadas h-full bg-roxo transition-[width] duration-500" style={{ width: `${s.progresso}%` }} />
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
              {ativo && <Sensor rotulo="Falta" valor={tempo(s.restanteMin)} />}
              {s.totalCamadas > 0 && <Sensor rotulo="Camada" valor={`${s.camada}/${s.totalCamadas}`} />}
              <Sensor rotulo="Bico" valor={`${s.bico} °C`} />
              <Sensor rotulo="Mesa" valor={`${s.mesa} °C`} />
            </div>
            {s.erro !== 0 && <p className="mt-3 text-xs font-semibold text-red-600">Erro na impressora (código {s.erro.toString(16).toUpperCase()}) — veja no app Bambu.</p>}
          </>
        )}
      </div>
    </section>
  );
}

function Sensor({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-md bg-zinc-50 px-2.5 py-2">
      <p className="text-[10px] font-bold tracking-wider text-cinza/60 uppercase">{rotulo}</p>
      <p className="mt-0.5 text-sm font-bold">{valor}</p>
    </div>
  );
}
