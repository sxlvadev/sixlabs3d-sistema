"use client";

import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { sair } from "@/app/login/actions";
import { itensMenu } from "@/lib/menu";


function ativo(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

function Lateral({ path }: { path: string }) {
  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-white p-4 md:flex">
      <Image
        src="/marca/logo-horizontal.png"
        alt="SixLabs3D"
        width={180}
        height={62}
        className="mb-6"
      />
      <nav className="flex flex-1 flex-col gap-1">
        {itensMenu.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
              ativo(path, i.href)
                ? "bg-roxo text-white"
                : "text-cinza hover:bg-roxo-claro"
            }`}
          >
            <span className="mr-2">{i.icone}</span>
            {i.rotulo}
          </Link>
        ))}
      </nav>
      <form action={sair}>
        <button className="w-full rounded-lg px-3 py-2 text-left text-sm text-cinza/70 hover:bg-zinc-100">
          ↩ Sair
        </button>
      </form>
    </aside>
  );
}

function Inferior({ path }: { path: string }) {
  const principais = itensMenu.filter((i) => i.celular);
  const maisAtivo = itensMenu.some((i) => !i.celular && ativo(path, i.href));
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-zinc-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {principais.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
            ativo(path, i.href) ? "text-roxo" : "text-cinza/70"
          }`}
        >
          <span className="text-xl">{i.icone}</span>
          {i.rotulo}
        </Link>
      ))}
      <Link
        href="/mais"
        className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
          maisAtivo || path === "/mais" ? "text-roxo" : "text-cinza/70"
        }`}
      >
        <span className="text-xl">☰</span>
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
