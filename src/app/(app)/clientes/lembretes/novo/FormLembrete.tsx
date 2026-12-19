"use client";

import Link from "next/link";
import { useActionState } from "react";
import { CampoCliente } from "../../../pedidos/CampoCliente";
import { criarLembrete } from "../actions";

const campo = "mt-1 w-full min-h-11 rounded-lg bg-zinc-100 px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-roxo/40 md:text-[15px]";

export function FormLembrete({ clientes, cliente, hoje, amanha }: { clientes: { id: string; nome: string }[]; cliente: string | null; hoje: string; amanha: string }) {
  const [estado, acao, salvando] = useActionState(criarLembrete, {});
  return (
    <form action={acao} className="space-y-4 rounded-xl bg-superficie p-4 md:p-5">
      <div className="text-sm font-medium">
        Cliente *
        <CampoCliente clientes={clientes} inicial={cliente} className={campo} />
      </div>
      <label className="block text-sm font-medium">
        Lembrar de *
        <input name="titulo" required maxLength={200} defaultValue={estado.titulo} placeholder="Ex.: Cobrar restante do #31" className={campo} />
        <span className="mt-1 block text-xs font-normal text-cinza/60">Com o número do pedido (#31), a mensagem do WhatsApp já sai com os dados dele.</span>
      </label>
      <label className="block text-sm font-medium">
        Dia *
        <input name="data" type="date" required min={hoje} defaultValue={estado.data ?? amanha} className={`${campo} min-h-12 min-w-0 appearance-none`} />
      </label>
      {estado.erro && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {estado.erro}
        </p>
      )}
      <div className="flex gap-2">
        <button disabled={salvando} className="min-h-11 flex-1 rounded-md bg-roxo px-4 text-sm font-bold text-white hover:bg-roxo-escuro disabled:opacity-60">
          {salvando ? "Salvando..." : "Salvar lembrete"}
        </button>
        <Link href="/clientes/lembretes" className="flex min-h-11 items-center rounded-md bg-zinc-100 px-5 text-sm font-bold">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
