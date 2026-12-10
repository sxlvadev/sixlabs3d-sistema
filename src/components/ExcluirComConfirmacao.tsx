"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

/** Botão "Excluir" que pede confirmação na própria página (sem a janela do navegador). */
export function ExcluirComConfirmacao({
  id,
  rotulo,
  pergunta,
  acao,
}: {
  id: string;
  rotulo: string;
  pergunta: string;
  acao: (f: FormData) => Promise<{ erro?: string } | void>;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState("");

  async function excluir(f: FormData) {
    setErro("");
    const r = await acao(f); // se der certo, a action redireciona
    if (r?.erro) setErro(r.erro);
  }

  if (!confirmando)
    return (
      <button type="button" onClick={() => setConfirmando(true)} className="text-sm text-red-600 hover:underline">
        {rotulo}
      </button>
    );

  return (
    <form action={excluir} className="rounded-lg border border-red-200 bg-red-50 p-4">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm font-semibold text-red-800">{pergunta}</p>
      <p className="mt-0.5 text-xs text-red-700/80">Isso não pode ser desfeito.</p>
      {erro && <p role="alert" className="mt-2 text-sm font-medium text-red-700">{erro}</p>}
      <div className="mt-3 flex gap-2">
        <BotaoConfirmar />
        <button type="button" onClick={() => setConfirmando(false)} className="rounded-lg border border-zinc-300 bg-superficie px-4 py-2 text-sm font-medium">
          Cancelar
        </button>
      </div>
    </form>
  );
}

function BotaoConfirmar() {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-60">
      {pending ? "Excluindo..." : "Sim, excluir"}
    </button>
  );
}
