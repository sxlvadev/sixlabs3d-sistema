"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/Logo";
import { SeletorTema } from "@/components/SeletorTema";
import { entrar } from "./actions";

const CAMPO =
  "h-[50px] w-full rounded-lg border border-zinc-300 bg-superficie px-3 text-base text-cinza outline-none placeholder:text-[#76717F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-roxo aria-invalid:border-red-300 dark:placeholder:text-[#9C97A8]";

export default function LoginPage() {
  const [estado, acao, enviando] = useActionState(entrar, {});
  const [ver, setVer] = useState(false);
  const senhaRef = useRef<HTMLInputElement>(null);

  // depois de um erro, volta o foco para a senha (o e-mail continua preenchido)
  useEffect(() => {
    if (estado.erro) senhaRef.current?.focus();
  }, [estado]);

  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-roxo-claro px-6 py-8 dark:bg-cinza-claro">
      {/* Textura topográfica nas bordas; o centro fica limpo pela máscara */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[url(/marca/textura.svg)] bg-size-[96px_96px] bg-center opacity-[0.19] [mask-image:radial-gradient(ellipse_330px_320px_at_center,transparent_55%,#000_135%)] dark:bg-[url(/marca/textura-escuro.svg)] dark:opacity-[0.14]"
      />
      <SeletorTema className="absolute top-4 right-4 z-10 w-52 bg-superficie" />
      <form action={acao} className="relative flex w-full max-w-sm flex-col gap-3">
        <Logo vertical width={223} height={133} className="mb-[18px] self-center" priority />
        <input
          name="email"
          type="email"
          required
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="E-mail"
          aria-label="E-mail"
          defaultValue={estado.email}
          aria-invalid={!!estado.erro}
          aria-describedby={estado.erro ? "erro-login" : undefined}
          className={CAMPO}
        />
        <div className="relative">
          <input
            ref={senhaRef}
            name="senha"
            type={ver ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Senha"
            aria-label="Senha"
            aria-invalid={!!estado.erro}
            aria-describedby={estado.erro ? "erro-login" : undefined}
            className={`${CAMPO} pr-12 [&::-ms-reveal]:hidden`}
          />
          <button
            type="button"
            onClick={() => setVer(!ver)}
            aria-label={ver ? "Ocultar senha" : "Mostrar senha"}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-lg text-cinza/60 hover:text-cinza focus-visible:outline-2 focus-visible:outline-roxo"
          >
            {ver ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
          </button>
        </div>
        <label className="flex min-h-6 cursor-pointer items-center gap-2 text-sm text-cinza">
          <input name="manter" type="checkbox" defaultChecked className="size-4 accent-roxo" />
          Manter conectado
        </label>
        {estado.erro && (
          <p id="erro-login" role="alert" className="text-sm text-red-700">
            {estado.erro}
          </p>
        )}
        <button
          disabled={enviando}
          className="h-12 rounded-lg bg-roxo font-semibold text-white hover:bg-roxo-escuro focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-roxo disabled:opacity-70"
        >
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
