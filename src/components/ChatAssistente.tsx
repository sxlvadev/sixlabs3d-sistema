"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Minus, RotateCcw, Sparkles } from "lucide-react";
import { conversarAssistente, type Mensagem } from "@/app/(app)/pedidos/assistente/actions";

/** Chave do sessionStorage e evento usados para entregar o pedido montado ao formulário */
export const CHAVE_RASCUNHO = "sixlabs-rascunho-pedido";
export const EVENTO_RASCUNHO = "sixlabs:rascunho-pedido";

const BOAS_VINDAS = `Me mande o pedido de uma vez, do seu jeito, ou cole a conversa do WhatsApp. Eu preencho tudo o que estiver nela:
• Itens, quantidades e cores
• Peso e tempo de cada peça (aí o preço sai sozinho)
• Cliente, prazo, canal, desconto e observações

Ex.: "3 chaveiros de guitarra pra Ana, 2 pretos e 1 amarelo, 16g e 1h21 cada, entrega sexta, já pagou 30"`;

/** Janelinha de chat no canto inferior direito; fica no layout, então a conversa sobrevive à navegação. */
export function ChatAssistente() {
  const [aberto, setAberto] = useState(false);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState("");
  const [pensando, iniciar] = useTransition();
  const fim = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  useEffect(() => {
    fim.current?.scrollIntoView({ block: "end" });
  }, [mensagens, pensando, aberto]);

  useEffect(() => {
    if (aberto) campo.current?.focus();
  }, [aberto]);

  // caixa cresce com o texto (até ~8 linhas, depois rola)
  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight + 2, 192)}px`;
  }, [texto, aberto]);

  function enviar() {
    const t = texto.trim();
    if (!t || pensando) return;
    const anteriores = mensagens;
    const nova = [...anteriores, { papel: "voce" as const, texto: t }];
    setMensagens(nova);
    setTexto("");
    setErro("");
    iniciar(async () => {
      const r = await conversarAssistente(nova);
      if (r.erro) {
        setErro(r.erro);
        setMensagens(anteriores); // devolve o texto ao campo, sem duplicar a conversa
        setTexto(t);
      } else if (r.rascunho) {
        sessionStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(r.rascunho));
        window.dispatchEvent(new Event(EVENTO_RASCUNHO));
        setMensagens([...nova, { papel: "assistente", texto: "Pedido montado e aberto no formulário. Confira e salve." }]);
        setAberto(false); // libera a tela para conferir o formulário
        router.push("/pedidos/novo");
        router.refresh(); // traz o cliente que o assistente acabou de cadastrar
      } else if (r.texto) {
        setMensagens([...nova, { papel: "assistente", texto: r.texto }]);
      }
    });
  }

  const posicao = "fixed right-3 bottom-20 z-30 md:right-4 md:bottom-4";

  if (!aberto)
    return (
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Assistente"
        className={`${posicao} flex h-11 items-center gap-2 rounded-full bg-roxo pr-4 pl-3 max-md:in-[body:has([data-barra-salvar])]:bottom-42 max-md:in-[body:has([data-barra-salvar=editar])]:hidden max-md:in-[body:has([data-barra-salvar])]:px-3.5 text-sm font-semibold text-white shadow-lg transition-transform hover:bg-roxo-escuro active:scale-95`}
      >
        <Sparkles className="size-4" strokeWidth={2} aria-hidden />
        {/* com a barra de salvar na tela, no celular fica só o ícone */}
        <span className="max-md:in-[body:has([data-barra-salvar])]:hidden">Assistente</span>
        {mensagens.length > 0 && <span className="size-2 rounded-full bg-white/80" aria-label="conversa em andamento" />}
      </button>
    );

  return (
    <section
      aria-label="Assistente de pedidos"
      className={`${posicao} flex h-[min(520px,calc(100dvh-7rem))] w-[min(380px,calc(100vw-1.5rem))] origin-bottom-right flex-col overflow-hidden rounded-lg border border-linha bg-superficie shadow-xl`}
    >
      <header className="flex items-center gap-2 border-b border-linha px-3 py-2">
        <Sparkles className="size-4 text-roxo" strokeWidth={2} aria-hidden />
        <h2 className="flex-1 text-sm font-bold">Assistente de pedidos</h2>
        {mensagens.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMensagens([]);
              setErro("");
            }}
            aria-label="Recomeçar conversa"
            title="Recomeçar"
            className="grid size-10 place-items-center rounded-md text-cinza/60 hover:bg-zinc-100"
          >
            <RotateCcw className="size-4" strokeWidth={2} />
          </button>
        )}
        <button type="button" onClick={() => setAberto(false)} aria-label="Minimizar" className="grid size-10 place-items-center rounded-md text-cinza/60 hover:bg-zinc-100">
          <Minus className="size-4" strokeWidth={2} />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
        <Balao papel="assistente" texto={BOAS_VINDAS} />
        {mensagens.map((m, i) => (
          <Balao key={i} {...m} />
        ))}
        {pensando && <p className="text-xs text-cinza/50">Pensando...</p>}
        {erro && <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{erro}</p>}
        <div ref={fim} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          enviar();
        }}
        className="flex items-end gap-2 border-t border-linha p-2"
      >
        <label className="sr-only" htmlFor="msg-assistente">
          Mensagem
        </label>
        <textarea
          id="msg-assistente"
          ref={campo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !("ontouchstart" in window)) {
              e.preventDefault();
              enviar();
            }
          }}
          rows={2}
          placeholder="Ex.: 20 chaveiros pra Loja X, entrega sexta"
          className="max-h-48 min-h-10 flex-1 resize-none overflow-y-auto rounded-md border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-roxo"
        />
        <button
          disabled={pensando || !texto.trim()}
          aria-label="Enviar"
          className="grid size-10 shrink-0 place-items-center rounded-md bg-roxo text-white hover:bg-roxo-escuro disabled:opacity-50"
        >
          <ArrowUp className="size-5" strokeWidth={2} />
        </button>
      </form>
    </section>
  );
}

function Balao({ papel, texto }: Mensagem) {
  const voce = papel === "voce";
  return (
    <div
      className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
        voce ? "self-end bg-roxo text-white" : "self-start border border-linha bg-cinza-claro"
      }`}
    >
      {texto}
    </div>
  );
}
