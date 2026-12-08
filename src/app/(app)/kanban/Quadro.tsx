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
import { reais } from "@/lib/format";
import { STATUS, estaAtrasado, formatarData, infoCanal } from "../pedidos/tipos";
import { moverPedido } from "./actions";

export type CardPedido = {
  id: string;
  numero: number;
  cliente: string;
  status: string;
  canal: string;
  data_entrega: string | null;
  total: number;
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
      sensors={sensores}
      onDragStart={(e) => setArrastando(cards.find((c) => c.id === e.active.id) ?? null)}
      onDragEnd={aoSoltar}
      onDragCancel={() => setArrastando(null)}
    >
      {aviso && (
        <button onClick={() => setAviso("")} className="mb-3 w-full rounded-lg bg-green-50 px-3 py-2 text-left text-sm text-green-800">
          ✓ {aviso} <span className="float-right text-green-600">✕</span>
        </button>
      )}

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
      className={`flex w-[78vw] max-w-72 shrink-0 snap-start flex-col rounded-xl p-2 transition md:w-64 ${
        isOver ? "bg-roxo-claro ring-2 ring-roxo" : "bg-zinc-200/60"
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
              className="rounded bg-zinc-100 px-2 py-1 text-xs"
              aria-label="Voltar etapa"
            >
              ←
            </button>
          )}
          <Link
            href={`/pedidos/${card.id}`}
            onPointerDown={(e) => e.stopPropagation()}
            className="flex-1 rounded bg-zinc-100 px-2 py-1 text-center text-xs"
          >
            Abrir
          </Link>
          {proximo && (
            <button
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onMover(card.id, proximo)}
              className="rounded bg-roxo px-2 py-1 text-xs text-white"
              aria-label="Avançar etapa"
            >
              →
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
      className={`cursor-grab rounded-lg bg-white p-2.5 shadow-sm select-none ${atrasado ? "border-l-4 border-red-500" : ""} ${
        flutuando ? "rotate-2 shadow-xl" : ""
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-bold text-cinza/50">#{card.numero}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{card.cliente}</span>
        <span className="text-xs">{infoCanal(card.canal).icone}</span>
      </div>
      <p className="mt-0.5 line-clamp-2 text-xs text-cinza/70">{card.resumo}</p>
      <div className="mt-1 flex items-center justify-between text-xs">
        <span className={atrasado ? "font-bold text-red-600" : "text-cinza/60"}>
          📅 {formatarData(card.data_entrega)}
          {atrasado && " atrasado"}
        </span>
        <b>{reais(card.total)}</b>
      </div>
      {children}
    </div>
  );
}
