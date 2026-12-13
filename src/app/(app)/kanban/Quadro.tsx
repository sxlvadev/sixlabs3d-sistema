"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { ArrowLeft, ArrowRight, CalendarDays, Check, X } from "lucide-react";
import { Icone } from "@/components/Icone";
import { reais } from "@/lib/format";
import { STATUS, diasEntre, estaAtrasado, formatarData, haDias, infoCanal } from "../pedidos/tipos";
import { moverPedido } from "./actions";

export type CardPedido = {
  id: string;
  numero: number;
  cliente: string;
  status: string;
  canal: string;
  data_entrega: string | null;
  criado: string;
  total: number;
  falta: number;
  resumo: string;
  baixa: boolean;
};

export function Quadro({ iniciais, hoje }: { iniciais: CardPedido[]; hoje: string }) {
  const [cards, setCards] = useState(iniciais);
  const [arrastando, setArrastando] = useState<CardPedido | null>(null);
  const [aviso, setAviso] = useState("");
  const [, iniciar] = useTransition();

  // toque: segurar 200ms para arrastar (assim a rolagem lateral continua funcionando)
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  function mover(id: string, status: string) {
    const card = cards.find((c) => c.id === id);
    if (!card || card.status === status) return;
    const antes = cards;
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, status } : c)));
    if ((status === "pronto" || status === "entregue") && !card.baixa) {
      setAviso(`Pedido #${card.numero}: filamento descontado do estoque.`);
      setCards((cs) => cs.map((c) => (c.id === id ? { ...c, status, baixa: true } : c)));
    }
    iniciar(async () => {
      const r = await moverPedido(id, status);
      if (r.erro) {
        setCards(antes);
        setAviso(r.erro);
      }
    });
  }

  function aoSoltar(e: DragEndEvent) {
    setArrastando(null);
    if (e.over) mover(String(e.active.id), String(e.over.id));
  }

  return (
    <DndContext
      id="quadro-pedidos"
      sensors={sensores}
      onDragStart={(e) => setArrastando(cards.find((c) => c.id === e.active.id) ?? null)}
      onDragEnd={aoSoltar}
      onDragCancel={() => setArrastando(null)}
    >
      {aviso && (
        <button onClick={() => setAviso("")} className="mb-3 w-full rounded-md border border-green-200 bg-green-50 px-3 py-2 text-left text-sm text-green-800">
          <span className="flex items-center gap-2"><Check className="size-4" aria-hidden /> <span className="flex-1">{aviso}</span><X className="size-4 text-green-600" aria-label="Fechar" /></span>
        </button>
      )}

      {/* celular: atalhos para pular direto para uma coluna */}
      <nav aria-label="Ir para coluna" className="-mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4 md:hidden">
        {STATUS.map((s) => {
          const qtd = cards.filter((c) => c.status === s.valor).length;
          return (
            <button
              key={s.valor}
              type="button"
              onClick={() => document.getElementById(`coluna-${s.valor}`)?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" })}
              className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${qtd ? s.cor : "bg-zinc-100 text-cinza/50"}`}
            >
              {s.rotulo} {qtd}
            </button>
          );
        })}
      </nav>

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 md:mx-0 md:px-0">
        {STATUS.map((s, idx) => {
          const daColuna = cards.filter((c) => c.status === s.valor);
          return (
            <Coluna key={s.valor} id={s.valor} titulo={s.rotulo} cor={s.cor} qtd={daColuna.length}>
              {daColuna.map((c) => (
                <Card
                  key={c.id}
                  card={c}
                  hoje={hoje}
                  anterior={STATUS[idx - 1]?.valor}
                  proximo={STATUS[idx + 1]?.valor}
                  onMover={mover}
                />
              ))}
            </Coluna>
          );
        })}
      </div>

      <DragOverlay>{arrastando && <ConteudoCard card={arrastando} hoje={hoje} flutuando />}</DragOverlay>
    </DndContext>
  );
}

function Coluna({ id, titulo, cor, qtd, children }: { id: string; titulo: string; cor: string; qtd: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section
      ref={setNodeRef}
      id={`coluna-${id}`}
      className={`flex w-[78vw] max-w-72 shrink-0 snap-start flex-col rounded-lg p-2 transition-colors md:w-60 xl:w-auto xl:max-w-none xl:min-w-0 xl:flex-1 xl:shrink ${
        isOver ? "bg-roxo-claro outline-2 outline-roxo" : "bg-zinc-200/60"
      }`}
    >
      <h2 className="mb-2 flex items-center justify-between px-1">
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${cor}`}>{titulo}</span>
        <span className="text-xs text-cinza/60">{qtd}</span>
      </h2>
      <div className="flex min-h-24 flex-1 flex-col gap-2">{children}</div>
    </section>
  );
}

function Card({
  card,
  hoje,
  anterior,
  proximo,
  onMover,
}: {
  card: CardPedido;
  hoje: string;
  anterior?: string;
  proximo?: string;
  onMover: (id: string, status: string) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: card.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={`touch-manipulation ${isDragging ? "opacity-30" : ""}`}>
      <ConteudoCard card={card} hoje={hoje}>
        {/* botões para mover sem arrastar (prático no celular) */}
        <div className="mt-2 flex gap-1">
          {anterior && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onMover(card.id, anterior)}
              className="grid min-h-9 min-w-10 place-items-center rounded border border-linha bg-superficie text-xs hover:bg-zinc-50"
              aria-label="Voltar etapa"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
            </button>
          )}
          <Link
            href={`/pedidos/${card.id}`}
            onPointerDown={(e) => e.stopPropagation()}
            className="grid min-h-9 flex-1 place-items-center rounded border border-linha bg-superficie text-xs font-medium hover:bg-zinc-50"
          >
            Abrir
          </Link>
          {proximo && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onMover(card.id, proximo)}
              className="grid min-h-9 min-w-10 place-items-center rounded bg-roxo text-xs text-white hover:bg-roxo-escuro"
              aria-label="Avançar etapa"
            >
              <ArrowRight className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
      </ConteudoCard>
    </div>
  );
}

function ConteudoCard({ card, hoje, flutuando, children }: { card: CardPedido; hoje: string; flutuando?: boolean; children?: React.ReactNode }) {
  const atrasado = estaAtrasado(card, hoje);
  return (
    <div
      className={`cursor-grab rounded-md border bg-superficie p-2.5 select-none ${atrasado ? "border-red-300" : "border-linha"} ${
        flutuando ? "shadow-lg" : ""
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-bold text-cinza/50">#{card.numero}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{card.cliente}</span>
        <Icone i={infoCanal(card.canal).icone} className="size-3.5 text-cinza/50" />
      </div>
      <p className="mt-0.5 line-clamp-3 text-xs text-cinza/70">{card.resumo}</p>
      {card.status === "orcamento" && <p className="mt-0.5 text-[11px] text-cinza/50">Criado {haDias(diasEntre(card.criado, hoje))}</p>}
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className={`flex items-center gap-1 ${atrasado ? "font-bold text-red-600" : "text-cinza/60"}`}>
          <CalendarDays className="size-3.5" aria-hidden /> {formatarData(card.data_entrega)}
          {atrasado && " · atrasado"}
        </span>
        <b>{reais(card.total)}</b>
      </div>
      {/* só cobra quando a peça está pronta ou já saiu */}
      {(card.status === "pronto" || card.status === "entregue") && card.falta > 0 && (
        <p className="mt-1 text-right text-[11px] font-semibold text-amber-800">falta receber {reais(card.falta)}</p>
      )}
      {children}
    </div>
  );
}
