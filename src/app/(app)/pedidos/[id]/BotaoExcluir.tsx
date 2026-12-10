"use client";

import { ExcluirComConfirmacao } from "@/components/ExcluirComConfirmacao";

export function BotaoExcluir({ id, numero, acao }: { id: string; numero: number; acao: (f: FormData) => Promise<{ erro?: string } | void> }) {
  return <ExcluirComConfirmacao id={id} rotulo="Excluir pedido" pergunta={`Excluir o pedido #${numero}?`} acao={acao} />;
}
