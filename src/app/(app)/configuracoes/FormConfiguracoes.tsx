"use client";

import { useActionState, useState } from "react";
import { TituloBloco } from "@/components/Cabecalho";
import { gruposConfig, type Configuracoes } from "@/lib/configuracoes";
import { calcularCusto } from "@/lib/custos";
import { reais } from "@/lib/format";
import { salvarConfiguracoes } from "./actions";

export function FormConfiguracoes({ valores, precoKgPla }: { valores: Configuracoes; precoKgPla: number }) {
  const [estado, acao, salvando] = useActionState(salvarConfiguracoes, {});
  // o exemplo ao lado segue o que está digitado, antes de salvar
  const [atual, setAtual] = useState(valores);

  return (
    <form
      action={acao}
      onChange={(e) => {
        const campo = e.target as unknown as HTMLInputElement;
        if (campo.name) setAtual((v) => ({ ...v, [campo.name]: Number(campo.value) || 0 }));
      }}
      className="flex flex-wrap items-start gap-4"
    >
      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
        {gruposConfig.map((grupo) => (
          <section key={grupo.titulo} className="rounded-xl bg-superficie">
            <TituloBloco>{grupo.titulo}</TituloBloco>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              {grupo.campos.map((c) => (
                <label key={c.chave} className="block">
                  <span className="mb-1.5 block text-[11px] font-bold tracking-wider text-cinza/75 uppercase">{c.rotulo}</span>
                  <span className="relative block">
                    <input
                      name={c.chave}
                      type="number"
                      inputMode="decimal"
                      step={c.passo}
                      min="0"
                      required
                      defaultValue={valores[c.chave]}
                      className="block min-h-11 w-full rounded-lg bg-zinc-100 pr-16 pl-3 text-[15px] outline-none focus:ring-2 focus:ring-roxo/40"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-cinza/60">{c.unidade}</span>
                  </span>
                  <span className="mt-1.5 block text-xs text-cinza/60">{c.ajuda}</span>
                </label>
              ))}
            </div>
          </section>
        ))}

        <div className="sticky bottom-20 flex flex-wrap items-center justify-end gap-2.5 md:static">
          {estado.ok && !salvando && <span className="rounded-md bg-roxo-claro px-3 py-2 text-sm font-semibold text-roxo">✓ Salvo</span>}
          {estado.erro && <span className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</span>}
          <span className="text-[13px] text-cinza/60 max-md:hidden">Alterações não mudam pedidos já feitos.</span>
          <button disabled={salvando} className="min-h-11 rounded-md bg-roxo px-5.5 text-sm font-bold text-white hover:bg-roxo-escuro disabled:opacity-60 max-md:shadow-lg">
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>

      <Exemplo valores={atual} precoKg={precoKgPla} />
    </form>
  );
}

/** Peça de exemplo calculada com os valores do formulário */
function Exemplo({ valores, precoKg }: { valores: Configuracoes; precoKg: number }) {
  const c = calcularCusto({ peso_g: 100, tempo_min: 240, tempo_acabamento_min: 30, preco_kg: precoKg }, valores);
  const partes = [
    { r: "Filamento", v: c.filamento },
    { r: "Energia", v: c.energia },
    { r: "Desgaste", v: c.desgaste },
    { r: "Acabamento", v: c.acabamento },
  ];
  const pct = (n: number) => `${Number(n).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
  return (
    <aside className="min-w-0 flex-[1_1_300px] rounded-xl bg-superficie md:sticky md:top-8">
      <TituloBloco>Exemplo ao vivo</TituloBloco>
      <p className="px-4 pt-3 pb-1 text-[13px] text-cinza/75">
        Peça de <b className="text-cinza">100 g</b>, <b className="text-cinza">4 h</b> de impressão e <b className="text-cinza">30 min</b> de acabamento, em PLA
        {precoKg > 0 ? ` (média ${reais(precoKg)}/kg)` : " (sem rolo de PLA com preço)"}:
      </p>
      <div className="px-4 py-2">
        {partes.map((x) => (
          <div key={x.r} className="py-1.5">
            <div className="flex justify-between text-[13px]">
              <span className="text-cinza/75">{x.r}</span>
              <b>{reais(x.v)}</b>
            </div>
            <div className="mt-1 h-1 rounded-sm bg-zinc-100">
              <div className="h-full rounded-sm bg-roxo" style={{ width: `${c.subtotal ? (x.v / c.subtotal) * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mx-4 mt-1 flex justify-between py-2.5 text-sm">
        <span className="text-cinza/75">Custo com {pct(valores.margem_falha_pct)} de falha</span>
        <b>{reais(c.total)}</b>
      </div>
      <div className="mx-4 mb-4 flex items-baseline justify-between gap-2 rounded-md bg-roxo-claro p-3 text-roxo">
        <span className="text-[13px] font-semibold">Preço sugerido (+{pct(valores.margem_lucro_padrao_pct)})</span>
        <span className="text-[22px] font-extrabold whitespace-nowrap">{reais(c.precoEstimado)}</span>
      </div>
    </aside>
  );
}
