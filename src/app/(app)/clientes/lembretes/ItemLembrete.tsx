"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, MessageCircle } from "lucide-react";
import { iniciais } from "@/lib/format";
import { mudarOrcamento } from "../../pedidos/funil-actions";
import { EnviarEmail } from "../EnviarEmail";
import { resolverLembrete } from "./actions";
import type { Lembrete } from "./lembretes";

const opcao = "min-h-10 flex-1 rounded-md px-2.5 text-xs font-bold whitespace-nowrap hover:brightness-95 disabled:opacity-60";

/** Uma linha de lembrete: mensagem pronta no WhatsApp, feito e adiar. Na ficha, sem o nome do cliente. */
export function ItemLembrete({ l, naFicha }: { l: Lembrete; naFicha?: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();

  const rodar = (acao: () => Promise<{ erro?: string }>) =>
    iniciar(async () => {
      const r = await acao().catch(() => ({ erro: "Sem conexão. Tente de novo." }));
      setErro(r.erro ?? "");
      if (!r.erro) setAberto(false);
    });
  const contato = () => mudarOrcamento(l.pedidoId!, "contato");
  // retomar um orçamento é fazer contato: zera os dias parado, e o lembrete volta se ninguém responder
  const feito = () => (l.auto && l.orcamento ? contato() : resolverLembrete(l.chave, "feito"));

  const nome = l.cliente ?? "Sem cliente";
  const agora = l.grupo === "atrasado" || l.grupo === "hoje";
  const principal = `flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-md text-[13px] font-bold ${naFicha ? "" : "md:px-3"} ${
    agora ? "bg-roxo text-white hover:bg-roxo-escuro" : "bg-zinc-100 hover:brightness-95"
  }`;
  const secundario = "grid size-10 shrink-0 place-items-center rounded-md bg-zinc-100 hover:brightness-95";
  return (
    <li className="py-2.5">
      <div className="flex items-center gap-2 md:gap-3">
        <button
          type="button"
          onClick={() => setAberto((a) => !a)}
          aria-expanded={aberto}
          aria-label={`Feito ou adiar: ${l.titulo}`}
          className="-my-2 -ml-2 grid size-10 shrink-0 place-items-center"
        >
          <span className={`grid size-6 place-items-center rounded-full ${aberto ? "bg-roxo text-white" : "bg-zinc-100 text-cinza/60"}`}>
            <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
          </span>
        </button>
        {!naFicha && (
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-zinc-100 text-[13px] font-extrabold max-md:hidden" aria-hidden>
            {l.cliente ? iniciais(l.cliente) : "–"}
          </span>
        )}
        <Link href={l.href} className="min-w-0 flex-1 hover:brightness-[1.08]">
          <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <b className="text-sm wrap-break-word">{l.titulo}</b>
            {l.auto && <span className="rounded-full bg-zinc-100 px-[7px] py-px text-[10px] font-extrabold tracking-wide text-cinza/75 uppercase">Automático</span>}
          </span>
          <span className="mt-0.5 block text-xs text-cinza/75">
            {[!naFicha && nome, l.detalhe].filter(Boolean).join(" · ")}
            <span className={`font-bold ${naFicha ? "" : "md:hidden"} ${agora ? "text-roxo" : ""}`}>
              {naFicha && !l.detalhe ? "" : " · "}
              {l.quando}
            </span>
          </span>
        </Link>
        {!naFicha && <span className={`shrink-0 text-xs font-bold whitespace-nowrap max-md:hidden ${agora ? "text-roxo" : "text-cinza/60"}`}>{l.quando}</span>}
        {l.email && (
          <EnviarEmail
            compacto
            clienteId={l.clienteId}
            pedidoId={l.pedidoId}
            para={l.email}
            assunto={l.assunto}
            texto={l.texto}
            anexar={l.orcamento}
            className={l.porEmail ? `order-last ${principal}` : secundario}
          />
        )}
        <a
          href={l.whatsapp}
          target="_blank"
          rel="noreferrer"
          onClick={() => l.orcamento && rodar(contato)}
          aria-label={`Abrir WhatsApp com mensagem pronta para ${nome}`}
          className={l.porEmail ? secundario : principal}
        >
          <MessageCircle className="size-[15px]" strokeWidth={2} aria-hidden />
          {!naFicha && !l.porEmail && <span className="max-md:hidden">Mensagem</span>}
        </a>
      </div>
      {aberto && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button type="button" disabled={ocupado} onClick={() => rodar(feito)} className={`${opcao} bg-roxo text-white`}>
            Feito
          </button>
          {([1, 3, 7] as const).map((d) => (
            <button key={d} type="button" disabled={ocupado} onClick={() => rodar(() => resolverLembrete(l.chave, d))} className={`${opcao} bg-zinc-100`}>
              {d === 1 ? "Amanhã" : `Em ${d} dias`}
            </button>
          ))}
        </div>
      )}
      {erro && (
        <p role="alert" className="mt-1.5 text-xs font-semibold text-red-700">
          {erro}
        </p>
      )}
    </li>
  );
}
