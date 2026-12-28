"use client";

import { useRef, useState, useTransition } from "react";
import { Trash2 } from "lucide-react";

type Props = {
  /** o que será apagado: "o pedido #12", "Maria" */
  nome: string;
  /** o que vai embora junto */
  detalhe: string;
  /** se não dá para apagar, o motivo (a janela só avisa) */
  impedido?: string;
  acao: () => Promise<{ erro?: string }>;
};

/** Lixeira no canto do card: abre uma janela e só apaga depois de confirmar. */
export function Apagar({ nome, detalhe, impedido, acao }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();

  const confirmar = () =>
    iniciar(async () => {
      const r: { erro?: string } = await acao().catch(() => ({ erro: "Sem resposta. Confira a internet e tente de novo." }));
      if (r.erro) setErro(r.erro);
      else janela.current?.close();
    });

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErro("");
          janela.current?.showModal();
        }}
        aria-label={`Apagar ${nome}`}
        className="grid size-10 shrink-0 place-items-center rounded-md text-cinza/60 hover:bg-roxo-claro hover:text-roxo"
      >
        <Trash2 className="size-[18px]" strokeWidth={2} aria-hidden />
      </button>
      <dialog ref={janela} aria-label={`Apagar ${nome}`} className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-superficie p-5 text-left text-cinza backdrop:bg-black/60">
        <h2 className="text-lg font-extrabold">{impedido ? `Não dá para apagar ${nome}` : `Apagar ${nome}?`}</h2>
        <p className="mt-1.5 text-sm text-cinza/75">{impedido ?? `${detalhe} Isso não pode ser desfeito.`}</p>
        {erro && (
          <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {erro}
          </p>
        )}
        <div className="mt-4 flex gap-2">
          <button type="button" autoFocus onClick={() => janela.current?.close()} className="flex-1 rounded-lg border border-zinc-300 py-3 font-medium">
            {impedido ? "Entendi" : "Cancelar"}
          </button>
          {!impedido && (
            <button type="button" disabled={ocupado} onClick={confirmar} className="flex-1 rounded-lg bg-red-600 py-3 font-semibold text-white disabled:opacity-60">
              {ocupado ? "Apagando..." : "Apagar"}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
