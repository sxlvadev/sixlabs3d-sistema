"use client";

import { useActionState, useState } from "react";
import { ExcluirComConfirmacao } from "@/components/ExcluirComConfirmacao";
import { AvisoErro, BotoesForm, Campo, ROTULO, ariaErro, classeCampo, useFocoNoErro } from "@/components/Campo";
import { formatarCnpj, formatarTelefone } from "@/lib/format";
import { excluirCliente, salvarCliente } from "./actions";

export type Cliente = {
  id: string;
  nome: string;
  whatsapp: string | null;
  tipo: "PF" | "PJ";
  cnpj: string | null;
  observacoes: string | null;
};

export function FormCliente({ cliente }: { cliente?: Cliente }) {
  const [estado, acao, salvando] = useActionState(salvarCliente, {});
  const [tipo, setTipo] = useState<"PF" | "PJ">(cliente?.tipo ?? "PF");
  const ref = useFocoNoErro(estado);
  // depois de um erro, os campos voltam com o que foi digitado
  const v = estado.valores;
  const e = estado.campos ?? {};

  return (
    <div className="space-y-4">
      <form ref={ref} action={acao} noValidate className="space-y-4 rounded-lg border border-linha bg-superficie p-4 md:p-6">
        {cliente && <input type="hidden" name="id" value={cliente.id} />}

        <Campo nome="nome" rotulo="Nome" obrigatorio erro={e.nome}>
          <input id="nome" name="nome" autoComplete="off" defaultValue={v?.nome ?? cliente?.nome} className={classeCampo(e.nome)} {...ariaErro("nome", e.nome)} />
        </Campo>

        <Campo nome="whatsapp" rotulo="WhatsApp" erro={e.whatsapp}>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="(98) 98888-7777"
            defaultValue={v?.whatsapp ?? formatarTelefone(cliente?.whatsapp)}
            className={classeCampo(e.whatsapp)}
            {...ariaErro("whatsapp", e.whatsapp)}
          />
        </Campo>

        <fieldset>
          <legend className={ROTULO}>Tipo</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {(["PF", "PJ"] as const).map((t) => (
              <label
                key={t}
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-3 text-center text-sm font-medium has-focus-visible:ring-2 has-focus-visible:ring-roxo/30 ${
                  tipo === t ? "border-roxo bg-roxo-claro text-roxo" : "border-zinc-300"
                }`}
              >
                <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="sr-only" />
                {t === "PF" ? "Pessoa física" : "Empresa (PJ)"}
              </label>
            ))}
          </div>
        </fieldset>

        {tipo === "PJ" && (
          <Campo nome="cnpj" rotulo="CNPJ" erro={e.cnpj} ajuda="Opcional. Sai no PDF do orçamento.">
            <input
              id="cnpj"
              name="cnpj"
              inputMode="numeric"
              placeholder="00.000.000/0000-00"
              defaultValue={v?.cnpj ?? formatarCnpj(cliente?.cnpj)}
              className={classeCampo(e.cnpj)}
              {...ariaErro("cnpj", e.cnpj)}
            />
          </Campo>
        )}

        <Campo nome="observacoes" rotulo="Observações">
          <textarea id="observacoes" name="observacoes" rows={3} defaultValue={v?.observacoes ?? cliente?.observacoes ?? ""} className={classeCampo()} />
        </Campo>

        <AvisoErro texto={estado.erro} />
        <BotoesForm salvando={salvando} voltar="/clientes" />
      </form>

      {cliente && <ExcluirComConfirmacao id={cliente.id} rotulo="Excluir cliente" pergunta={`Excluir ${cliente.nome}?`} acao={excluirCliente} />}
    </div>
  );
}
