"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell } from "lucide-react";
import { linkWhatsApp, reais } from "@/lib/format";
import { Icone } from "@/components/Icone";
import { Apagar } from "@/components/Apagar";
import { apagarCliente } from "./actions";
import { AcoesOrcamento } from "../pedidos/AcoesOrcamento";
import { infoCanal } from "../pedidos/tipos";
import type { CardFunil, ColunaFunil } from "./funil";
import { assuntoEmail, mensagem } from "./mensagens";

const MARCA = { contato: "bg-cinza/30", orcamento: "bg-amber-400", negociando: "bg-roxo/70", fechado: "bg-roxo" };

export function QuadroFunil({ colunas }: { colunas: ColunaFunil[] }) {
  const [etapa, setEtapa] = useState<ColunaFunil["etapa"]>("orcamento");
  return (
    <>
      {/* celular: uma etapa por vez */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] lg:hidden">
        {colunas.map((c) => (
          <button
            key={c.etapa}
            type="button"
            onClick={() => setEtapa(c.etapa)}
            aria-pressed={etapa === c.etapa}
            className={`min-h-10 shrink-0 rounded-full px-3.5 text-[13px] font-bold ${etapa === c.etapa ? "bg-roxo text-white" : "bg-superficie"}`}
          >
            {c.rotulo} <span className="opacity-70">{c.qtd}</span>
          </button>
        ))}
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-4">
        {colunas.map((c) => (
          <section key={c.etapa} aria-label={c.rotulo} className={`min-w-0 space-y-2 rounded-xl bg-superficie p-3 ${etapa === c.etapa ? "" : "max-lg:hidden"}`}>
            <header className="px-1 pt-0.5 pb-1">
              <div className="flex items-center gap-2">
                <span className={`size-2.5 shrink-0 rounded-[3px] ${MARCA[c.etapa]}`} />
                <h2 className="text-[13px] font-extrabold text-nowrap">{c.rotulo}</h2>
                <span className="text-xs font-bold text-cinza/60">{c.qtd}</span>
              </div>
              {c.etapa !== "contato" && <p className="mt-0.5 ml-[18px] text-xs text-cinza/60">{reais(c.soma)}</p>}
            </header>
            {c.cards.map((card) => (
              <Card key={card.id} card={card} contato={c.etapa === "contato"} orcamento={c.etapa === "orcamento" || c.etapa === "negociando"} />
            ))}
            {!c.qtd && <p className="px-1 py-4 text-center text-xs text-cinza/50">Ninguém aqui agora</p>}
            {c.rodape && (
              <Link href={c.rodape.href} className="block p-1 text-xs font-bold text-roxo">
                {c.rodape.texto}
              </Link>
            )}
          </section>
        ))}
      </div>
    </>
  );
}

function Card({ card, contato, orcamento }: { card: CardFunil; contato: boolean; orcamento: boolean }) {
  const canal = card.canal && infoCanal(card.canal);
  const dados = { cliente: card.nome === "Sem cliente" ? null : card.nome, itens: card.descricao, valor: card.valor };
  const texto = mensagem("retomar", dados);
  return (
    <article className="relative space-y-2 rounded-[10px] bg-zinc-50 p-3">
      {contato && (
        <div className="absolute top-1 right-1 z-1">
          <Apagar nome={card.nome} detalhe="As notas, os lembretes e os e-mails deste cliente vão junto." acao={() => apagarCliente(card.id)} />
        </div>
      )}
      <Link href={card.href} className={`block space-y-2 hover:brightness-[1.08] ${contato ? "pr-9" : ""}`}>
        <span className="flex items-center justify-between gap-2">
          <b className="truncate text-sm">{card.nome}</b>
          {card.numero && <span className="text-xs font-bold text-cinza/60">#{card.numero}</span>}
        </span>
        <span className="line-clamp-2 text-xs leading-snug text-cinza/75">{card.descricao}</span>
        <span className="flex flex-wrap items-center gap-1.5 text-xs text-cinza/60">
          {canal && (
            <>
              <Icone i={canal.icone} className="size-3.5 shrink-0" />
              <span className="sr-only">{canal.rotulo}</span>
            </>
          )}
          <span className={`rounded-full px-[7px] py-0.5 font-bold whitespace-nowrap ${card.parado ? "bg-roxo-claro text-roxo" : "bg-zinc-100 text-cinza/75"}`}>{card.tempo}</span>
          {card.valor != null && <b className="ml-auto text-sm font-extrabold whitespace-nowrap text-cinza">{reais(card.valor)}</b>}
        </span>
        {card.lembrete && (
          <span className={`flex items-center gap-1.5 text-xs font-semibold ${card.lembrete.agora ? "text-roxo" : "text-cinza/60"}`}>
            <Icone i={Bell} className="size-3.5 shrink-0" /> {card.lembrete.texto}
          </span>
        )}
      </Link>
      {/* sem número no cadastro, o WhatsApp abre para escolher a conversa */}
      {orcamento && (
        <AcoesOrcamento
          id={card.id}
          negociando={card.negociando}
          porEmail={card.porEmail}
          email={
            card.email
              ? {
                  clienteId: card.clienteId,
                  pedidoId: card.id,
                  para: card.email,
                  assunto: assuntoEmail({ numero: card.numero!, status: "orcamento" }),
                  // o primeiro e-mail apresenta o orçamento; depois, retoma
                  texto: card.contatado ? texto : mensagem("enviar", dados),
                  anexar: true,
                }
              : undefined
          }
          whatsapp={linkWhatsApp(card.whatsapp, texto) ?? `https://wa.me/?text=${encodeURIComponent(texto)}`}
        />
      )}
    </article>
  );
}
