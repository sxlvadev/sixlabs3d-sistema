"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Icone } from "@/components/Icone";
import { Logo } from "@/components/Logo";
import { entrar } from "./actions";

/* Grade fina de 24px, como a mesa de impressão: textura técnica sem sombra nem gradiente chamativo */
const GRADE = {
  backgroundImage:
    "linear-gradient(to right, rgb(255 255 255 / 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.08) 1px, transparent 1px)",
  backgroundSize: "24px 24px",
};

const CAMPO =
  "w-full rounded-md border bg-superficie py-3 pl-10 text-base text-cinza outline-none transition-colors placeholder:text-cinza/35 focus:border-roxo focus:ring-2 focus:ring-roxo/20";

export default function LoginPage() {
  const [estado, acao, enviando] = useActionState(entrar, {});
  const [verSenha, setVerSenha] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const senhaRef = useRef<HTMLInputElement>(null);

  // depois de um erro, volta o foco para a senha (o e-mail continua preenchido)
  useEffect(() => {
    if (estado.erro) senhaRef.current?.focus();
  }, [estado]);

  const borda = estado.erro ? "border-red-300" : "border-zinc-300";

  return (
    <main className="flex flex-1 bg-cinza-claro lg:bg-superficie">
      {/* Painel da marca (só em telas largas) */}
      <aside
        className="relative hidden w-[44%] max-w-xl flex-col justify-between overflow-hidden bg-roxo p-10 text-white lg:flex"
        style={GRADE}
      >
        <Image
          src="/marca/icone.webp"
          alt=""
          width={1600}
          height={2000}
          priority
          className="pointer-events-none absolute -right-16 -bottom-20 w-[26rem] max-w-none opacity-[0.12] brightness-0 invert"
        />
        <div className="relative flex items-center gap-3">
          <Image src="/marca/icone.webp" alt="" width={32} height={40} className="h-10 w-8 brightness-0 invert" />
          <span className="text-lg font-bold tracking-tight">SixLabs3D</span>
        </div>
        <div className="relative max-w-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-white/60">Sistema de gestão</p>
          <h1 className="mt-3 text-3xl font-bold leading-tight">
            Pedidos, fila de impressão e estoque em um só lugar.
          </h1>
        </div>
        <p className="relative text-xs text-white/60">Impressão 3D · São Luís – MA</p>
      </aside>

      {/* Formulário */}
      <section className="flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:mb-10">
            {/* lg:hidden fica no bloco: dentro do Logo o dark:block venceria */}
            <div className="lg:hidden">
              <Logo width={204} height={72} priority />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-cinza lg:mt-0">Entrar</h2>
            <p className="mt-1 text-sm text-cinza/60">Acesse o painel da SixLabs3D.</p>
          </div>

          <form
            action={acao}
            className="space-y-4 rounded-lg border border-linha bg-superficie p-5 sm:p-6 lg:border-0 lg:p-0"
          >
            <div>
              <label htmlFor="email" className="text-[11px] font-semibold uppercase tracking-wide text-cinza/60">
                E-mail
              </label>
              <div className="relative mt-1.5">
                <Icone i={Mail} className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-cinza/40" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="voce@exemplo.com"
                  defaultValue={estado.email}
                  aria-invalid={!!estado.erro}
                  aria-describedby={estado.erro ? "erro-login" : undefined}
                  className={`${CAMPO} ${borda} pr-3`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="senha" className="text-[11px] font-semibold uppercase tracking-wide text-cinza/60">
                Senha
              </label>
              <div className="relative mt-1.5">
                <Icone i={Lock} className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-cinza/40" />
                <input
                  ref={senhaRef}
                  id="senha"
                  name="senha"
                  type={verSenha ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  aria-invalid={!!estado.erro}
                  aria-describedby={estado.erro ? "erro-login" : capsLock ? "aviso-caps" : undefined}
                  onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                  onBlur={() => setCapsLock(false)}
                  className={`${CAMPO} ${borda} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setVerSenha((v) => !v)}
                  aria-label={verSenha ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={verSenha}
                  className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-cinza/50 hover:text-roxo"
                >
                  <Icone i={verSenha ? EyeOff : Eye} className="size-[18px]" />
                </button>
              </div>
              {capsLock && (
                <p id="aviso-caps" className="mt-1.5 text-xs font-medium text-amber-800">
                  Caps Lock está ativado.
                </p>
              )}
            </div>

            <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-sm text-cinza/80 select-none">
              <input name="manter" type="checkbox" defaultChecked className="size-[18px] accent-roxo" />
              Manter conectado neste aparelho
            </label>

            <div aria-live="polite">
              {estado.erro && (
                <p
                  id="erro-login"
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
                >
                  <Icone i={AlertCircle} className="mt-0.5 size-4 shrink-0" />
                  {estado.erro}
                </p>
              )}
            </div>

            <button
              disabled={enviando}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-roxo font-semibold text-white hover:bg-roxo-escuro disabled:opacity-70"
            >
              {enviando ? (
                <>
                  <Icone i={Loader2} className="size-4 animate-spin" />
                  Entrando…
                </>
              ) : (
                <>
                  Entrar
                  <Icone i={ArrowRight} className="size-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-cinza/45 lg:text-left">
            Acesso restrito · SixLabs3D
          </p>
        </div>
      </section>
    </main>
  );
}
