"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { calcularCusto, lucro, precoEfetivo, precoKgPara, type ParamsCusto } from "@/lib/custos";
import type { FilamentoResumo } from "@/lib/dados";
import { reais } from "@/lib/format";
import { MATERIAIS } from "../filamentos/tipos";
import { salvarProduto } from "./actions";
import { FotoUpload } from "./FotoUpload";
import { CATEGORIAS, type Produto } from "./tipos";

const campo =
  "mt-1 w-full rounded-lg border border-zinc-300 bg-superficie px-3 py-2.5 outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20";

const n = (s: string) => {
  const v = Number(s.replace(",", "."));
  return Number.isFinite(v) ? v : 0;
};

export function FormProduto({
  produto,
  params,
  filamentos,
}: {
  produto?: Produto;
  params: ParamsCusto;
  filamentos: FilamentoResumo[];
}) {
  const [estado, acao, salvando] = useActionState(salvarProduto, {});

  // valores "ao vivo" para o cálculo
  const [material, setMaterial] = useState(produto?.material ?? "PLA");
  const [filamentoId, setFilamentoId] = useState(produto?.filamento_id ?? "");
  const [peso, setPeso] = useState(String(produto?.peso_medio_g ?? ""));
  const [horas, setHoras] = useState(String(Math.floor((produto?.tempo_medio_min ?? 0) / 60) || ""));
  const [minutos, setMinutos] = useState(String((produto?.tempo_medio_min ?? 0) % 60 || ""));
  const [acab, setAcab] = useState(String(produto?.tempo_acabamento_min || ""));
  const [manual, setManual] = useState(produto?.preco_manual != null ? String(produto.preco_manual) : "");

  const { precoKg, origem } = precoKgPara(material, filamentoId || null, filamentos);
  const c = calcularCusto(
    { peso_g: n(peso), tempo_min: n(horas) * 60 + n(minutos), tempo_acabamento_min: n(acab), preco_kg: precoKg },
    params,
  );
  const preco = precoEfetivo(manual.trim() ? n(manual) : null, c.precoEstimado);
  const l = lucro(preco, c.total);
  const rolosDoMaterial = filamentos.filter(
    (f) => f.ativo && f.material.toLowerCase() === material.toLowerCase(),
  );

  return (
    <form action={acao} className="space-y-4">
      {produto && <input type="hidden" name="id" value={produto.id} />}

      <section className="space-y-4 rounded-lg bg-superficie p-4 md:p-6 border border-linha">
        <label className="block text-sm font-medium">
          Nome *
          <input name="nome" required defaultValue={produto?.nome} className={campo} />
        </label>

        <fieldset>
          <legend className="text-sm font-medium">Categoria *</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {CATEGORIAS.map((cat) => (
              <label key={cat.valor} className="cursor-pointer">
                <input
                  type="radio"
                  name="categoria"
                  value={cat.valor}
                  defaultChecked={(produto?.categoria ?? "personalizado") === cat.valor}
                  className="peer sr-only"
                />
                <span className="inline-block rounded-full border border-zinc-300 px-3 py-1.5 text-sm peer-checked:border-roxo peer-checked:bg-roxo-claro peer-checked:text-roxo">
                  {cat.rotulo}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-sm font-medium">
          Descrição
          <textarea name="descricao" rows={2} defaultValue={produto?.descricao ?? ""} className={campo} />
        </label>

        <FotoUpload inicial={produto?.foto_url ?? null} />
      </section>

      <section className="space-y-4 rounded-lg bg-superficie p-4 md:p-6 border border-linha">
        <h2 className="font-semibold">Impressão</h2>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">
            Material
            <input
              name="material"
              list="materiais-produto"
              value={material}
              onChange={(e) => {
                setMaterial(e.target.value);
                setFilamentoId("");
              }}
              className={campo}
            />
            <datalist id="materiais-produto">
              {MATERIAIS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </label>
          <label className="block text-sm font-medium">
            Rolo (para o custo)
            <select name="filamento_id" value={filamentoId} onChange={(e) => setFilamentoId(e.target.value)} className={campo}>
              <option value="">Média do {material}</option>
              {rolosDoMaterial.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.cor}
                  {f.marca ? ` · ${f.marca}` : ""} ({reais(f.preco_kg)}/kg)
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="block text-sm font-medium">
            Peso (g) *
            <input name="peso_medio_g" type="number" step="0.1" min="0" inputMode="decimal" required value={peso} onChange={(e) => setPeso(e.target.value)} className={campo} />
          </label>
          <div className="text-sm font-medium">
            Tempo de impressão
            <div className="mt-1 flex gap-1">
              <input name="tempo_h" type="number" min="0" inputMode="numeric" placeholder="h" value={horas} onChange={(e) => setHoras(e.target.value)} className="w-full rounded-lg border border-zinc-300 px-2 py-2.5 outline-none focus:border-roxo" aria-label="Horas" />
              <input name="tempo_m" type="number" min="0" max="59" inputMode="numeric" placeholder="min" value={minutos} onChange={(e) => setMinutos(e.target.value)} className="w-full rounded-lg border border-zinc-300 px-2 py-2.5 outline-none focus:border-roxo" aria-label="Minutos" />
            </div>
          </div>
          <label className="col-span-2 block text-sm font-medium md:col-span-1">
            Acabamento (min)
            <input name="tempo_acabamento_min" type="number" min="0" inputMode="numeric" value={acab} onChange={(e) => setAcab(e.target.value)} className={campo} />
          </label>
        </div>
      </section>

      <section className="space-y-3 rounded-lg bg-superficie p-4 md:p-6 border border-linha">
        <h2 className="font-semibold">Custo e preço (por unidade)</h2>
        {origem === "nenhum" && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Nenhum rolo de {material} cadastrado: o custo do filamento está zerado. Cadastre em Filamentos.
          </p>
        )}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm md:grid-cols-3">
          <Linha rotulo={`Filamento${origem === "media" ? " (média)" : ""}`} valor={c.filamento} />
          <Linha rotulo="Energia" valor={c.energia} />
          <Linha rotulo="Desgaste" valor={c.desgaste} />
          <Linha rotulo="Acabamento" valor={c.acabamento} />
          <Linha rotulo={`Falha (${params.margem_falha_pct}%)`} valor={c.falha} />
          <div className="col-span-2 flex justify-between border-t border-zinc-200 pt-1 font-bold md:col-span-1 md:border-t-0">
            <dt>Custo total</dt>
            <dd>{reais(c.total)}</dd>
          </div>
        </dl>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="rounded-lg bg-roxo-claro p-3">
            <p className="text-xs text-roxo">Preço estimado ({params.margem_lucro_padrao_pct}%)</p>
            <p className="text-xl font-bold text-roxo">{reais(c.precoEstimado)}</p>
          </div>
          <label className="block text-sm font-medium">
            Preço manual (opcional)
            <input
              name="preco_manual"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              placeholder={c.precoEstimado.toFixed(2)}
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              className={campo}
            />
          </label>
        </div>

        <p className={`rounded-lg px-3 py-2 text-sm font-medium ${l.valor >= 0 ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`}>
          {manual.trim() ? "Com o preço manual" : "Com o preço estimado"} de {reais(preco)}: lucro de {reais(l.valor)} por peça ({l.margemPct}% do preço)
        </p>
      </section>

      {estado.erro && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</p>}

      <div className="flex gap-2">
        <button disabled={salvando} className="flex-1 rounded-lg bg-roxo py-3 font-semibold text-white hover:bg-roxo-escuro disabled:opacity-60 md:flex-none md:px-8">
          {salvando ? "Salvando..." : "Salvar"}
        </button>
        <Link href="/catalogo" className="rounded-lg border border-zinc-300 px-5 py-3 font-medium">
          Cancelar
        </Link>
      </div>
    </form>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div className="flex justify-between">
      <dt className="text-cinza/70">{rotulo}</dt>
      <dd>{reais(valor)}</dd>
    </div>
  );
}
