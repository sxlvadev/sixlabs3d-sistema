"use client";

import { useState, useTransition } from "react";
import { reais, valorDigitado } from "@/lib/format";
import { excluirLancamento, lancar, salvarSaldoInicial } from "./actions";

const campo =
  "mt-1 min-h-11 w-full min-w-0 appearance-none rounded-lg border border-zinc-300 bg-superficie px-3 py-2 text-base outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20 md:text-sm";
const principal = "min-h-11 rounded-lg bg-roxo px-5 text-sm font-semibold text-white hover:bg-roxo-escuro disabled:opacity-50";

function useEnvio() {
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();
  const enviar = (acao: () => Promise<{ erro?: string }>, aoTerminar: () => void) =>
    iniciar(async () => {
      const r = await acao().catch(() => ({ erro: "Sem conexão. Tente de novo." }));
      setErro(r.erro ?? "");
      if (!r.erro) aoTerminar();
    });
  return { erro, ocupado, enviar };
}

const Erro = ({ texto }: { texto: string }) =>
  texto ? (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
      {texto}
    </p>
  ) : null;

/** Sem `atual` é o primeiro uso; com ele, corrige o valor informado */
export function SaldoInicial({ atual }: { atual?: number }) {
  const [valor, setValor] = useState(atual == null ? "" : atual.toFixed(2).replace(".", ","));
  const [aberto, setAberto] = useState(atual == null);
  const { erro, ocupado, enviar } = useEnvio();
  if (!aberto)
    return (
      <button type="button" onClick={() => setAberto(true)} className="min-h-10 text-xs font-medium text-cinza/60 hover:underline">
        Corrigir saldo inicial
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        enviar(
          () => salvarSaldoInicial(valorDigitado(valor)),
          () => setAberto(false),
        );
      }}
      className="max-w-md space-y-3 rounded-xl bg-superficie p-4 md:p-5"
    >
      <h2 className="font-bold">{atual == null ? "Quanto a empresa tem hoje?" : "Corrigir saldo inicial"}</h2>
      {atual == null && <p className="text-sm text-cinza/75">Some conta e dinheiro. Daqui pra frente, pagamentos e compras mexem nesse saldo sozinhos.</p>}
      <label className="block text-sm font-medium">
        Saldo (R$)
        <input inputMode="decimal" required value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" className={campo} />
      </label>
      <Erro texto={erro} />
      <button disabled={ocupado || !valor.trim() || !Number.isFinite(valorDigitado(valor))} className={principal}>
        {ocupado ? "Salvando..." : atual == null ? "Começar o caixa" : "Salvar"}
      </button>
    </form>
  );
}

export function NovoLancamento({ hoje }: { hoje: string }) {
  const [aberto, setAberto] = useState(false);
  const [saida, setSaida] = useState(true);
  const [valor, setValor] = useState("");
  const [descricao, setDescricao] = useState("");
  const [data, setData] = useState(hoje);
  const { erro, ocupado, enviar } = useEnvio();
  if (!aberto)
    return (
      <button type="button" onClick={() => setAberto(true)} className={`w-full sm:w-auto ${principal}`}>
        + Entrada ou saída
      </button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        enviar(
          () => lancar({ saida, valor: valorDigitado(valor), descricao, data }),
          () => {
            setAberto(false);
            setValor("");
            setDescricao("");
            setData(hoje);
          },
        );
      }}
      className="space-y-3 rounded-xl bg-superficie p-4 md:p-5"
    >
      <div className="grid grid-cols-2 gap-2">
        {[true, false].map((s) => (
          <button
            key={String(s)}
            type="button"
            aria-pressed={saida === s}
            onClick={() => setSaida(s)}
            className={`min-h-11 rounded-lg border text-sm font-medium ${
              saida !== s ? "border-zinc-300" : s ? "border-red-600 bg-red-50 text-red-700" : "border-green-600 bg-green-50 text-green-700"
            }`}
          >
            {s ? "− Saída" : "+ Entrada"}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block min-w-0 text-sm font-medium">
          Valor (R$)
          <input inputMode="decimal" required value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" className={campo} />
        </label>
        <label className="block min-w-0 text-sm font-medium">
          Data
          <input type="date" required max={hoje} value={data} onChange={(e) => setData(e.target.value)} className={campo} />
        </label>
      </div>
      <label className="block text-sm font-medium">
        Descrição
        <input
          required
          maxLength={200}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder={saida ? "Energia, embalagem, retirada..." : "Venda avulsa, aporte..."}
          className={campo}
        />
      </label>
      <Erro texto={erro} />
      <div className="flex gap-2">
        <button disabled={ocupado || !(valorDigitado(valor) > 0)} className={`flex-1 ${principal}`}>
          {ocupado ? "Lançando..." : "Lançar"}
        </button>
        <button type="button" onClick={() => setAberto(false)} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-cinza/75">
          Cancelar
        </button>
      </div>
    </form>
  );
}

export function Excluir({ id, valor }: { id: string; valor: number }) {
  const [certeza, setCerteza] = useState(false);
  const { erro, ocupado, enviar } = useEnvio();
  return certeza ? (
    <button
      type="button"
      disabled={ocupado}
      onClick={() =>
        enviar(
          () => excluirLancamento(id),
          () => setCerteza(false),
        )
      }
      className="min-h-10 rounded-md bg-red-600 px-3 text-xs font-semibold text-white disabled:opacity-60"
    >
      {erro ? "Tentar de novo" : "Excluir?"}
    </button>
  ) : (
    <button type="button" onClick={() => setCerteza(true)} aria-label={`Excluir lançamento de ${reais(valor)}`} className="grid size-10 place-items-center text-red-500">
      ✕
    </button>
  );
}
