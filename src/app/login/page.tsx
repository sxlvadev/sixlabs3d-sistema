"use client";

import Image from "next/image";
import { useActionState } from "react";
import { entrar } from "./actions";

export default function LoginPage() {
  const [estado, acao, enviando] = useActionState(entrar, {});

  return (
    <main className="flex flex-1 items-center justify-center bg-roxo-claro p-6">
      <form
        action={acao}
        className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-8 shadow-lg"
      >
        <Image
          src="/marca/logo-horizontal.png"
          alt="SixLabs3D"
          width={240}
          height={82}
          className="mx-auto"
          priority
        />
        <p className="text-center text-sm text-cinza/70">Sistema de gestão</p>

        <label className="block text-sm font-medium">
          E-mail
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20"
          />
        </label>
        <label className="block text-sm font-medium">
          Senha
          <input
            name="senha"
            type="password"
            required
            autoComplete="current-password"
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2.5 outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20"
          />
        </label>

        <label className="flex min-h-6 cursor-pointer items-center gap-2 text-sm">
          <input name="manter" type="checkbox" defaultChecked className="size-4 accent-roxo" />
          Manter conectado
        </label>

        {estado.erro && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {estado.erro}
          </p>
        )}

        <button
          disabled={enviando}
          className="w-full rounded-lg bg-roxo py-2.5 font-semibold text-white transition hover:bg-roxo-escuro disabled:opacity-60"
        >
          {enviando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
