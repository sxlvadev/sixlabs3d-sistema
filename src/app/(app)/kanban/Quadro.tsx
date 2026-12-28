"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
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
import { ArrowLeft, ArrowRight, Check, MoreVertical, X } from "lucide-react";
import { BotaoNovo, Cabecalho } from "@/components/Cabecalho";
import { reais } from "@/lib/format";
import { STATUS, diasEntre, estaAtrasado, formatarData, haDias } from "../pedidos/tipos";
import { moverPedido } from "./actions";
import { DURACAO_SOLTAR, SOLTAR, semMovimento, useDeslizar } from "./animacao";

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

/** sigla do canal no canto do card */
const SIGLA: Record<string, string> = { whatsapp: "WA", instagram: "IG" };
/** ponto colorido do título de cada coluna */
const PONTO: Record<string, string> = {
  orcamento: "bg-cinza/40",
  aprovado: "bg-cinza",
  produzindo: "bg-roxo",
  acabamento: "bg-roxo",
  pronto: "bg-roxo",
  entregue: "bg-cinza/40",
};

const plural = (n: number, palavra: string) => `${n} ${palavra}${n === 1 ? "" : "s"}`;

export function Quadro({ iniciais, hoje }: { iniciais: CardPedido[]; hoje: string }) {
  const [cards, setCards] = useState(iniciais);
  const [arrastando, setArrastando] = useState<CardPedido | null>(null);
  const [aviso, setAviso] = useState("");
  const [verEntregues, setVerEntregues] = useState(false);
  const [, iniciar] = useTransition();
  const fotografar = useDeslizar(cards);
  // o encaixe da rolagem briga com o arrastar: fica desligado até o card assentar
  const [encaixe, setEncaixe] = useState(true);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);

  // toque: segurar 200ms para arrastar (assim a rolagem lateral continua funcionando)
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  function mover(id: string, status: string, solto = false) {
    const card = cards.find((c) => c.id === id);
    if (!card || card.status === status) return;
    const antes = cards;
    fotografar(solto ? id : undefined);
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, status } : c)));
    if ((status === "pronto" || status === "entregue") && !card.baixa) {
      setAviso(`Pedido #${card.numero}: filamento descontado do estoque.`);
      setCards((cs) => cs.map((c) => (c.id === id ? { ...c, status, baixa: true } : c)));
    }
    iniciar(async () => {
      const r = await moverPedido(id, status);
      if (r.erro) {
        fotografar();
        setCards(antes);
        setAviso(r.erro);
      }
    });
  }

  function aoPegar(id: string) {
    clearTimeout(espera.current);
    setEncaixe(false);
    setArrastando(cards.find((c) => c.id === id) ?? null);
  }

  /** `coluna`: onde o card caiu; no celular ela desliza para o lugar antes de o encaixe voltar */
  function largar(coluna?: string) {
    setArrastando(null);
    espera.current = setTimeout(() => {
      if (coluna) document.getElementById(`coluna-${coluna}`)?.scrollIntoView({ behavior: semMovimento() ? "auto" : "smooth", inline: "start", block: "nearest" });
      espera.current = setTimeout(() => setEncaixe(true), 500);
    }, DURACAO_SOLTAR);
  }

  function aoSoltar(e: DragEndEvent) {
    const coluna = e.over ? String(e.over.id) : undefined;
    largar(coluna);
    if (coluna) mover(String(e.active.id), coluna, true);
  }

  const andamento = cards.filter((c) => c.status !== "entregue");
  const entregues = cards.filter((c) => c.status === "entregue");
  // a coluna de entregues fica recolhida numa faixa, a não ser que esteja aberta ou recebendo um card
  const colunas = STATUS.filter((s) => s.valor !== "entregue" || verEntregues);

  return (
    <>
      <Cabecalho
        titulo="Kanban"
        resumo={
          <>
            {plural(andamento.length, "pedido")} em andamento · {reais(andamento.reduce((s, c) => s + c.total, 0))}
            <span className="max-md:hidden"> · arraste os cards ou use o botão de avançar</span>
          </>
        }
      >
        <BotaoNovo />
      </Cabecalho>

      <DndContext
        id="quadro-pedidos"
        sensors={sensores}
        onDragStart={(e) => aoPegar(String(e.active.id))}
        onDragEnd={aoSoltar}
        onDragCancel={() => largar()}
      >
        {aviso && (
          <button onClick={() => setAviso("")} className="mb-3 w-full rounded-md bg-roxo-claro px-3 py-2 text-left text-sm text-roxo">
            <span className="flex items-center gap-2">
              <Check className="size-4" aria-hidden /> <span className="flex-1">{aviso}</span>
              <X className="size-4" aria-label="Fechar" />
            </span>
          </button>
        )}

        {/* celular: atalhos para pular direto para uma coluna */}
        <nav aria-label="Ir para coluna" className="-mx-4 mb-3 flex overflow-x-auto px-4 [scrollbar-width:none] md:hidden">
          <div className="flex shrink-0 gap-0.5 rounded-lg bg-superficie p-[3px]">
            {STATUS.map((s) => {
              const qtd = cards.filter((c) => c.status === s.valor).length;
              return (
                <button
                  key={s.valor}
                  type="button"
                  onClick={() => {
                    if (s.valor === "entregue") setVerEntregues(true);
                    setTimeout(() => document.getElementById(`coluna-${s.valor}`)?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" }));
                  }}
                  className={`min-h-9 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap ${qtd ? "text-cinza" : "text-cinza/45"}`}
                >
                  {s.rotulo} <span className="opacity-70">{qtd}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className={`-mx-4 flex items-stretch gap-2.5 overflow-x-auto px-4 pb-4 md:mx-0 md:px-0 ${encaixe ? "snap-x snap-mandatory" : ""}`}>
          {colunas.map((s) => {
            const idx = STATUS.findIndex((x) => x.valor === s.valor);
            const daColuna = cards.filter((c) => c.status === s.valor);
            return (
              <Coluna
                key={s.valor}
                id={s.valor}
                titulo={s.rotulo}
                qtd={daColuna.length}
                total={daColuna.reduce((t, c) => t + c.total, 0)}
                onFechar={s.valor === "entregue" ? () => setVerEntregues(false) : undefined}
              >
                {daColuna.map((c) => (
                  <Card key={c.id} card={c} hoje={hoje} anterior={STATUS[idx - 1]} proximo={STATUS[idx + 1]} onMover={mover} />
                ))}
              </Coluna>
            );
          })}
          {!verEntregues && <FaixaEntregues qtd={entregues.length} onAbrir={() => setVerEntregues(true)} />}
        </div>

        <DragOverlay dropAnimation={semMovimento() ? null : SOLTAR}>
          {arrastando && (
            // a div de fora fica reta: é por ela que a biblioteca mede onde o card pousa
            <div>
              <div className="levantado">
                <ConteudoCard card={arrastando} hoje={hoje}>
                  <Acoes card={arrastando} proximo={STATUS[STATUS.findIndex((s) => s.valor === arrastando.status) + 1]} onMover={mover} />
                </ConteudoCard>
              </div>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </>
  );
}

function Coluna({ id, titulo, qtd, total, onFechar, children }: { id: string; titulo: string; qtd: number; total: number; onFechar?: () => void; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section
      ref={setNodeRef}
      id={`coluna-${id}`}
      className={`flex w-[78vw] max-w-72 shrink-0 snap-start flex-col rounded-[10px] transition-colors duration-200 md:min-h-[640px] md:w-60 xl:w-auto xl:max-w-none xl:min-w-0 xl:flex-1 xl:shrink ${
        isOver ? "bg-roxo-claro outline-2 outline-roxo" : "bg-zinc-50"
      }`}
    >
      <header className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className={`size-2 rounded-full ${PONTO[id]}`} />
          <h2 className="flex-1 text-[11px] font-bold tracking-wider uppercase">{titulo}</h2>
          <span className="text-xs font-bold text-cinza/60">{qtd}</span>
          {onFechar && (
            <button type="button" onClick={onFechar} aria-label="Recolher entregues" className="grid size-7 place-items-center rounded text-cinza/60 hover:text-cinza">
              <X className="size-3.5" aria-hidden />
            </button>
          )}
        </div>
        <p className="mt-0.5 ml-4 text-xs text-cinza/60">{reais(total)}</p>
      </header>
      <div className="flex min-h-24 flex-1 flex-col gap-2 p-2">
        {children}
        {qtd === 0 && <p className="px-2 py-5 text-center text-xs text-cinza/50">Solte um card aqui</p>}
      </div>
    </section>
  );
}

/** Entregues recolhidos numa faixa vertical; também aceita card arrastado */
function FaixaEntregues({ qtd, onAbrir }: { qtd: number; onAbrir: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: "entregue" });
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onAbrir}
      aria-label="Mostrar entregues"
      className={`flex w-12 shrink-0 flex-col items-center gap-2.5 rounded-lg py-3 transition-colors duration-200 ${isOver ? "bg-roxo-claro outline-2 outline-roxo" : "bg-zinc-50"}`}
    >
      <span className="size-2 rounded-full bg-cinza/40" />
      <span className="text-[11px] font-bold tracking-wider text-cinza/75 uppercase [writing-mode:vertical-rl]">Entregue · {qtd}</span>
    </button>
  );
}

type Etapa = (typeof STATUS)[number];

function Card({
  card,
  hoje,
  anterior,
  proximo,
  onMover,
}: {
  card: CardPedido;
  hoje: string;
  anterior?: Etapa;
  proximo?: Etapa;
  onMover: (id: string, status: string) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: card.id });
  return (
    <div ref={setNodeRef} data-card={card.id} {...attributes} {...listeners} className={`touch-manipulation ${isDragging ? "opacity-30" : ""}`}>
      <ConteudoCard card={card} hoje={hoje}>
        <Acoes card={card} anterior={anterior} proximo={proximo} onMover={onMover} />
      </ConteudoCard>
    </div>
  );
}

function Acoes({ card, anterior, proximo, onMover }: { card: CardPedido; anterior?: Etapa; proximo?: Etapa; onMover: (id: string, status: string) => void }) {
  const [menu, setMenu] = useState(false);
  const parar = (e: React.PointerEvent) => e.stopPropagation();
  return (
    <>
      <div className="mt-2 flex gap-1.5">
        {proximo ? (
          <button
            onPointerDown={parar}
            onClick={() => onMover(card.id, proximo.valor)}
            className="flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-md bg-roxo-claro text-xs font-bold whitespace-nowrap text-roxo hover:brightness-95"
          >
            {proximo.rotulo}
            <ArrowRight className="size-3.5" strokeWidth={2.5} aria-hidden />
          </button>
        ) : (
          <Link
            href={`/pedidos/${card.id}`}
            onPointerDown={parar}
            className="flex min-h-9 flex-1 items-center justify-center rounded-md bg-zinc-100 text-xs font-bold hover:brightness-95"
          >
            Abrir
          </Link>
        )}
        <button
          onPointerDown={parar}
          onClick={() => setMenu((m) => !m)}
          aria-label="Mais ações"
          aria-expanded={menu}
          className="grid w-9 place-items-center rounded-md text-cinza/60 hover:bg-zinc-100"
        >
          <MoreVertical className="size-4" aria-hidden />
        </button>
      </div>
      {menu && (
        <div className="mt-1.5 flex gap-1.5">
          {proximo && (
            <Link href={`/pedidos/${card.id}`} onPointerDown={parar} className="flex min-h-9 flex-1 items-center justify-center rounded-md bg-zinc-100 text-xs font-semibold">
              Abrir
            </Link>
          )}
          {anterior && (
            <button
              onPointerDown={parar}
              onClick={() => onMover(card.id, anterior.valor)}
              className="flex min-h-9 flex-1 items-center justify-center gap-1 rounded-md bg-zinc-100 text-xs font-semibold whitespace-nowrap"
            >
              <ArrowLeft className="size-3.5" aria-hidden /> {anterior.rotulo}
            </button>
          )}
        </div>
      )}
    </>
  );
}

function ConteudoCard({ card, hoje, children }: { card: CardPedido; hoje: string; children?: React.ReactNode }) {
  const atrasado = estaAtrasado(card, hoje);
  const dias = card.data_entrega ? diasEntre(hoje, card.data_entrega) : null;
  const quando =
    card.status === "orcamento"
      ? `criado ${haDias(diasEntre(card.criado, hoje))}`
      : card.status === "entregue" || dias == null
        ? ""
        : atrasado
          ? `atrasado ${plural(-dias, "dia")}`
          : dias === 0
            ? "hoje"
            : dias === 1
              ? "amanhã"
              : `em ${dias} dias`;
  return (
    <div
      className={`cursor-grab rounded-lg p-2.5 select-none ${atrasado ? "bg-roxo-claro" : "bg-superficie dark:bg-zinc-100"}`}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-bold text-cinza/60">#{card.numero}</span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold">{card.cliente}</span>
        <span className="text-[10px] font-bold text-cinza/60">{SIGLA[card.canal] ?? ""}</span>
      </div>
      <p className="mt-1 line-clamp-3 text-xs leading-snug text-cinza/75">{card.resumo}</p>
      <p className={`mt-2 text-[11px] ${atrasado ? "font-bold text-red-700" : "font-medium text-cinza/60"}`}>
        {formatarData(card.data_entrega)}
        {quando && ` · ${quando}`}
      </p>
      <p className="mt-0.5 text-sm font-extrabold whitespace-nowrap">{reais(card.total)}</p>
      {/* só cobra quando a peça está pronta ou já saiu */}
      {(card.status === "pronto" || card.status === "entregue") && card.falta > 0 && (
        <p className="mt-1 text-right text-[11px] font-bold text-roxo">falta receber {reais(card.falta)}</p>
      )}
      {children}
    </div>
  );
}
