"use client";

import { useState, useTransition } from "react";
import { MessageCircle, MoreVertical } from "lucide-react";
import { EnviarEmail, type EmailPronto } from "../clientes/EnviarEmail";
import { moverPedido } from "../kanban/actions";
import { mudarOrcamento, type MudancaOrcamento } from "./funil-actions";
import { MOTIVOS, type Motivo } from "./tipos";

const opcao = "flex min-h-10 flex-1 items-center justify-center rounded-md bg-zinc-100 px-2.5 text-xs font-bold whitespace-nowrap hover:brightness-95 disabled:opacity-60";

const principal = "flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-md bg-roxo-claro text-xs font-bold whitespace-nowrap text-roxo hover:brightness-95";
const icone = "grid size-10 shrink-0 place-items-center rounded-md text-cinza/60 hover:bg-zinc-100";

/** Cobrar no WhatsApp ou por e-mail (`porEmail` = o e-mail é o botão principal), trocar a etapa, fechar ou marcar como perdido. Usado no funil e na tela do pedido. */
export function AcoesOrcamento({
  id,
  whatsapp,
  email,
  porEmail,
  negociando,
  perdido,
}: {
  id: string;
  whatsapp: string;
  email?: EmailPronto;
  porEmail?: boolean;
  negociando: boolean;
  perdido?: Motivo | null;
}) {
  const [menu, setMenu] = useState<"" | "etapas" | "motivos">("");
  const [erro, setErro] = useState("");
  const [ocupado, iniciar] = useTransition();

  const rodar = (acao: () => Promise<{ erro?: string }>) =>
    iniciar(async () => {
      const r = await acao().catch(() => ({ erro: "Sem conexão. Tente de novo." }));
      setErro(r.erro ?? "");
      if (!r.erro) setMenu("");
    });
  const mudar = (m: MudancaOrcamento) => rodar(() => mudarOrcamento(id, m));

  return (
    <div className="space-y-1.5">
      {perdido ? (
        <button type="button" disabled={ocupado} onClick={() => mudar("reabrir")} className={`${opcao} w-full`}>
          Reabrir orçamento
        </button>
      ) : (
        <div className="flex gap-1.5">
          {porEmail && email && <EnviarEmail {...email} className={principal} />}
          <a
            href={whatsapp}
            target="_blank"
            rel="noreferrer"
            onClick={() => mudar("contato")}
            aria-label={porEmail ? "Mensagem no WhatsApp" : undefined}
            className={porEmail ? icone : principal}
          >
            <MessageCircle className={porEmail ? "size-4" : "size-3.5"} strokeWidth={2.2} aria-hidden /> {!porEmail && "Mensagem"}
          </a>
          {!porEmail && email && <EnviarEmail {...email} compacto className={icone} />}
          <button
            type="button"
            onClick={() => setMenu((m) => (m ? "" : "etapas"))}
            aria-label="Mudar etapa"
            aria-expanded={!!menu}
            className={icone}
          >
            <MoreVertical className="size-4" aria-hidden />
          </button>
        </div>
      )}
      {menu === "etapas" && (
        <div className="flex flex-wrap gap-1.5">
          <button type="button" disabled={ocupado} onClick={() => rodar(() => moverPedido(id, "aprovado"))} className={opcao}>
            Fechou
          </button>
          <button type="button" disabled={ocupado} onClick={() => mudar(negociando ? "enviado" : "negociando")} className={opcao}>
            {negociando ? "Voltar etapa" : "Negociando"}
          </button>
          <button type="button" disabled={ocupado} onClick={() => setMenu("motivos")} className={opcao}>
            Perdido
          </button>
        </div>
      )}
      {menu === "motivos" && (
        <div role="group" aria-label="Por que foi perdido?">
          <p className="mb-1 text-xs font-semibold text-cinza/75">Por que foi perdido?</p>
          <div className="flex flex-wrap gap-1.5">
            {MOTIVOS.map((m) => (
              <button key={m.valor} type="button" disabled={ocupado} onClick={() => mudar(m.valor)} className={opcao}>
                {m.rotulo}
              </button>
            ))}
          </div>
        </div>
      )}
      {erro && (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {erro}
        </p>
      )}
    </div>
  );
}
