"use client";

import Link from "next/link";
import { Logo } from "./Logo";
import { SeletorTema } from "./SeletorTema";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { sair } from "@/app/login/actions";
import { LogOut, Menu as IconeMenu } from "lucide-react";
import { itensMenu } from "@/lib/menu";
import { Icone } from "./Icone";


function ativo(path: string, href: string) {
  return href === "/" ? path === "/" : path === href || path.startsWith(href + "/");
}

function Lateral({ path }: { path: string }) {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-superficie p-4 md:flex">
      <Logo width={180} height={62} className="mb-6" />
      <nav className="flex flex-1 flex-col gap-1">
        {itensMenu.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              ativo(path, i.href)
                ? "bg-roxo-claro text-roxo"
                : "text-cinza hover:bg-zinc-100"
            }`}
          >
            <Icone i={i.icone} />
            {i.rotulo}
          </Link>
        ))}
      </nav>
      <SeletorTema className="mb-2" />
      <form action={sair}>
        <button className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-cinza/70 hover:bg-zinc-100">
          <LogOut className="size-4" strokeWidth={2} aria-hidden /> Sair
        </button>
      </form>
    </aside>
  );
}

function Inferior({ path }: { path: string }) {
  const principais = itensMenu.filter((i) => i.celular);
  const maisAtivo = itensMenu.some((i) => !i.celular && ativo(path, i.href));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-zinc-200 bg-superficie pb-[env(safe-area-inset-bottom)] md:hidden">
      {principais.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
            ativo(path, i.href) ? "text-roxo" : "text-cinza/70"
          }`}
        >
          <Icone i={i.icone} className="size-5" />
          {i.rotulo}
        </Link>
      ))}
      <Link
        href="/mais"
        className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
          maisAtivo || path === "/mais" ? "text-roxo" : "text-cinza/70"
        }`}
      >
        <IconeMenu className="size-5" strokeWidth={2} aria-hidden />
        Mais
      </Link>
    </nav>
  );
}

function LateralAtual() {
  return <Lateral path={usePathname()} />;
}
function InferiorAtual() {
  return <Inferior path={usePathname()} />;
}

// usePathname precisa de Suspense no Next 16; o fallback é o menu sem destaque
export function MenuLateral() {
  return (
    <Suspense fallback={<Lateral path="" />}>
      <LateralAtual />
    </Suspense>
  );
}

export function MenuInferior() {
  return (
    <Suspense fallback={<Inferior path="" />}>
      <InferiorAtual />
    </Suspense>
  );
}
