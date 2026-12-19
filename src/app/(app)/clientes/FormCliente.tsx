"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ExcluirComConfirmacao } from "@/components/ExcluirComConfirmacao";
import { formatarCnpj, formatarTelefone } from "@/lib/format";
import { excluirCliente, salvarCliente } from "./actions";

export type Cliente = {
  id: string;
  nome: string;
  whatsapp: string | null;
  email: string | null;
  tipo: "PF" | "PJ";
  cnpj: string | null;
  observacoes: string | null;
};

const campo =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20";

export function FormCliente({ cliente }: { cliente?: Cliente }) {
  const [estado, acao, salvando] = useActionState(salvarCliente, {});
  const [tipo, setTipo] = useState<"PF" | "PJ">(cliente?.tipo ?? "PF");

  return (
    <div className="space-y-4">
      <form action={acao} className="space-y-4 rounded-lg bg-superficie p-4 md:p-6 border border-linha">
        {cliente && <input type="hidden" name="id" value={cliente.id} />}

        <label className="block text-sm font-medium">
          Nome *
          <input name="nome" required defaultValue={cliente?.nome} className={campo} />
        </label>

        <label className="block text-sm font-medium">
          WhatsApp
          <input
            name="whatsapp"
            type="tel"
            inputMode="tel"
            placeholder="(98) 98888-7777"
            defaultValue={formatarTelefone(cliente?.whatsapp)}
            className={campo}
          />
        </label>

        <label className="block text-sm font-medium">
          E-mail
          <input name="email" type="email" maxLength={254} placeholder="cliente@email.com" defaultValue={cliente?.email ?? ""} className={campo} />
        </label>

        <fieldset>
          <legend className="text-sm font-medium">Tipo</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(["PF", "PJ"] as const).map((t) => (
              <label
                key={t}
                className={`cursor-pointer rounded-lg border px-3 py-2.5 text-center text-sm font-medium ${
                  tipo === t ? "border-roxo bg-roxo-claro text-roxo" : "border-zinc-300"
                }`}
              >
                <input
                  type="radio"
                  name="tipo"
                  value={t}
                  checked={tipo === t}
                  onChange={() => setTipo(t)}
                  className="sr-only"
                />
                {t === "PF" ? "Pessoa física" : "Empresa (PJ)"}
              </label>
            ))}
          </div>
        </fieldset>

        {tipo === "PJ" && (
          <label className="block text-sm font-medium">
            CNPJ (opcional)
            <input
              name="cnpj"
              inputMode="numeric"
              placeholder="00.000.000/0000-00"
              defaultValue={formatarCnpj(cliente?.cnpj)}
              className={campo}
            />
          </label>
        )}

        <label className="block text-sm font-medium">
          Observações
          <textarea name="observacoes" rows={3} defaultValue={cliente?.observacoes ?? ""} className={campo} />
        </label>

        {estado.erro && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</p>
        )}

        <div className="flex gap-2">
          <button
            disabled={salvando}
            className="flex-1 rounded-lg bg-roxo py-3 font-semibold text-white hover:bg-roxo-escuro disabled:opacity-60 md:flex-none md:px-8"
          >
            {salvando ? "Salvando..." : "Salvar"}
          </button>
          <Link href={cliente ? `/clientes/${cliente.id}` : "/clientes/lista"} className="rounded-lg border border-zinc-300 px-5 py-3 font-medium">
            Cancelar
          </Link>
        </div>
      </form>

      {cliente && (
        <ExcluirComConfirmacao id={cliente.id} rotulo="Excluir cliente" pergunta={`Excluir ${cliente.nome}?`} acao={excluirCliente} />
      )}
    </div>
  );
}
