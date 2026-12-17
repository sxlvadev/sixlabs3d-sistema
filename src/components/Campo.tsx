"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { Icone } from "./Icone";
import type { EstadoForm } from "@/lib/formulario";

/** Rótulo em caixa-alta pequena (padrão "oficina técnica", ver DESIGN.md) */
export const ROTULO = "text-[11px] font-semibold uppercase tracking-wide text-cinza/60";

/** Caixa de texto padrão. text-base: com menos de 16px o iPhone dá zoom ao tocar no campo */
export const classeCampo = (erro?: string) =>
  `mt-1.5 w-full rounded-md border bg-superficie px-3 py-2.5 text-base text-cinza outline-none transition-colors placeholder:text-cinza/35 focus:border-roxo focus:ring-2 focus:ring-roxo/20 ${
    erro ? "border-red-300" : "border-zinc-300"
  }`;

/** Props de acessibilidade para um campo com erro */
export const ariaErro = (nome: string, erro?: string) =>
  erro ? { "aria-invalid": true as const, "aria-describedby": `${nome}-erro` } : {};

/** Rótulo + campo + erro (ou ajuda) embaixo */
export function Campo({
  nome,
  rotulo,
  obrigatorio,
  erro,
  ajuda,
  className = "",
  children,
}: {
  nome: string;
  rotulo: string;
  obrigatorio?: boolean;
  erro?: string;
  ajuda?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={nome} className={ROTULO}>
        {rotulo}
        {obrigatorio && <span className="text-roxo"> *</span>}
      </label>
      {children}
      {erro ? (
        <p id={`${nome}-erro`} className="mt-1 flex items-center gap-1 text-xs font-medium text-red-700">
          <Icone i={AlertCircle} className="size-3.5 shrink-0" />
          {erro}
        </p>
      ) : (
        ajuda && <p className="mt-1 text-xs text-cinza/55">{ajuda}</p>
      )}
    </div>
  );
}

/** Aviso geral do formulário (erro do banco, vários campos com problema) */
export function AvisoErro({ texto }: { texto?: string }) {
  return (
    <div aria-live="polite">
      {texto && (
        <p role="alert" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <Icone i={AlertCircle} className="mt-0.5 size-4 shrink-0" />
          {texto}
        </p>
      )}
    </div>
  );
}

/** "Salvo" que aparece ao lado do botão depois de salvar */
export function AvisoSalvo({ texto = "Salvo" }: { texto?: string }) {
  return (
    <span role="status" className="flex items-center gap-1 text-sm font-medium text-green-700">
      <Icone i={Check} className="size-4" />
      {texto}
    </span>
  );
}

/** Botão principal com carregando */
export function BotaoSalvar({ salvando, rotulo = "Salvar", rotuloSalvando = "Salvando…", className = "" }: { salvando: boolean; rotulo?: string; rotuloSalvando?: string; className?: string }) {
  return (
    <button
      disabled={salvando}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-md bg-roxo px-8 font-semibold text-white hover:bg-roxo-escuro disabled:opacity-70 ${className}`}
    >
      {salvando && <Icone i={Loader2} className="size-4 animate-spin" />}
      {salvando ? rotuloSalvando : rotulo}
    </button>
  );
}

/** Salvar + Cancelar no fim dos formulários de cadastro */
export function BotoesForm({ salvando, voltar }: { salvando: boolean; voltar: string }) {
  return (
    <div className="flex gap-2 pt-1">
      <BotaoSalvar salvando={salvando} className="flex-1 md:flex-none" />
      <Link href={voltar} className="flex min-h-12 items-center rounded-md border border-zinc-300 px-5 font-medium hover:bg-zinc-50">
        Cancelar
      </Link>
    </div>
  );
}

/** Depois de um erro, leva o foco (e a tela) ao primeiro campo marcado */
export function useFocoNoErro(estado: EstadoForm) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!estado.campos) return;
    ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [estado]);
  return ref;
}
