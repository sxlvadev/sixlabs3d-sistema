"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { CHAVE_RASCUNHO, EVENTO_RASCUNHO } from "@/components/ChatAssistente";
import type { Rascunho } from "../assistente/actions";
import { FormPedido } from "../FormPedido";

type Props = Omit<React.ComponentProps<typeof FormPedido>, "pedido" | "itensIniciais">;

/** Formulário de novo pedido que aceita um pedido montado pelo assistente */
export function NovoPedido(props: Props) {
  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    const ler = () => {
      const bruto = sessionStorage.getItem(CHAVE_RASCUNHO);
      if (!bruto) return;
      sessionStorage.removeItem(CHAVE_RASCUNHO);
      try {
        setRascunho(JSON.parse(bruto));
        setVersao((v) => v + 1); // remonta o formulário com os dados novos
      } catch {
        /* rascunho inválido: ignora */
      }
    };
    ler();
    window.addEventListener(EVENTO_RASCUNHO, ler);
    return () => window.removeEventListener(EVENTO_RASCUNHO, ler);
  }, []);

  return (
    <div className="space-y-3">
      {rascunho && (
        <div className="flex items-start gap-2 rounded-lg border border-roxo/30 bg-roxo-claro px-3 py-2.5 text-sm text-roxo">
          <Sparkles className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden />
          <div>
            <b>Montado pelo assistente.</b> Confira tudo antes de salvar.
            {rascunho.avisos.map((a) => (
              <span key={a} className="block text-red-700">
                {a}
              </span>
            ))}
          </div>
        </div>
      )}
      <FormPedido
        key={versao}
        {...props}
        pedido={rascunho ? { ...rascunho.pedido, data_entrega: rascunho.pedido.data_entrega ?? props.entregaPadrao } : undefined}
        itensIniciais={rascunho?.itens}
      />
    </div>
  );
}
