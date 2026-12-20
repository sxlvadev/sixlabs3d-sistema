"use client";

import { useRef, useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { enviarEmail } from "./email-actions";

const campo = "mt-1 w-full rounded-lg border border-zinc-300 bg-superficie px-3 py-2.5 text-base outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20";

export type EmailPronto = {
  clienteId: string | null;
  pedidoId?: string | null;
  para: string | null;
  assunto: string;
  texto: string;
  /** já vem marcado para anexar o orçamento */
  anexar?: boolean;
};
type Props = EmailPronto & {
  /** sem rótulo, só o ícone */
  compacto?: boolean;
  className?: string;
};

/** Botão que abre o e-mail pronto para revisar; só sai quando o dono confirma. */
export function EnviarEmail({ clienteId, pedidoId = null, para, assunto, texto, anexar = false, compacto, className = "" }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const [aberta, setAberta] = useState(false);
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [ocupado, iniciar] = useTransition();

  const abrir = () => {
    setErro("");
    setEnviado(false);
    setAberta(true);
    janela.current?.showModal();
  };
  const enviar = (form: FormData) =>
    iniciar(async () => {
      const r: { erro?: string } = await enviarEmail({
        clienteId,
        pedidoId,
        para: String(form.get("para")),
        assunto: String(form.get("assunto")),
        texto: String(form.get("texto")),
        anexar: form.get("anexar") === "on",
      }).catch(() => ({ erro: "Sem resposta. Veja nos Enviados do Gmail antes de tentar de novo." }));
      setErro(r.erro ?? "");
      setEnviado(!r.erro);
    });

  return (
    <>
      <button type="button" onClick={abrir} aria-label={compacto ? "Enviar e-mail" : undefined} className={className}>
        <Mail className="size-4" strokeWidth={2} aria-hidden />
        {!compacto && "E-mail"}
      </button>
      <dialog
        ref={janela}
        aria-label="Enviar e-mail"
        onClose={() => setAberta(false)}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl bg-superficie p-4 text-cinza backdrop:bg-black/60 md:p-6"
      >
        {aberta &&
          (enviado ? (
            <div className="space-y-4">
              <p role="status" className="font-bold">
                E-mail enviado.
              </p>
              <button type="button" onClick={() => janela.current?.close()} className="w-full rounded-lg bg-roxo py-3 font-semibold text-white hover:bg-roxo-escuro">
                Fechar
              </button>
            </div>
          ) : (
            // onSubmit em vez de action: com erro, o que foi digitado continua no formulário
            <form
              onSubmit={(e) => {
                e.preventDefault();
                enviar(new FormData(e.currentTarget));
              }}
              className="space-y-3 text-left"
            >
              <h2 className="text-lg font-extrabold">Enviar e-mail</h2>
              <label className="block text-sm font-medium">
                Para
                <input name="para" type="email" required maxLength={254} defaultValue={para ?? ""} placeholder="cliente@email.com" className={campo} />
              </label>
              <label className="block text-sm font-medium">
                Assunto
                <input name="assunto" required maxLength={150} defaultValue={assunto} className={campo} />
              </label>
              <label className="block text-sm font-medium">
                Mensagem
                <textarea name="texto" required rows={6} maxLength={5000} defaultValue={texto} className={campo} />
              </label>
              {pedidoId && (
                <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm">
                  <input name="anexar" type="checkbox" defaultChecked={anexar} className="size-4 accent-roxo" />
                  Anexar o orçamento em PDF
                </label>
              )}
              {erro && (
                <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                  {erro}
                </p>
              )}
              <div className="flex gap-2">
                <button disabled={ocupado} className="flex-1 rounded-lg bg-roxo py-3 font-semibold text-white hover:bg-roxo-escuro disabled:opacity-60">
                  {ocupado ? "Enviando..." : "Enviar"}
                </button>
                <button type="button" onClick={() => janela.current?.close()} className="rounded-lg border border-zinc-300 px-5 py-3 font-medium">
                  Cancelar
                </button>
              </div>
            </form>
          ))}
      </dialog>
    </>
  );
}
