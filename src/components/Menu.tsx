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

/** `badge`: número de lembretes de hoje, ao lado de Clientes */
type Props = { path: string; badge: React.ReactNode };
type ComBadge = Pick<Props, "badge">;

function Lateral({ path, badge }: Props) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col bg-superficie px-4 py-5 md:flex">
      <Link href="/" aria-label="Ir para o início" className="mb-5 ml-1.5 w-fit">
        <Logo width={170} height={60} />
      </Link>
      <nav className="flex flex-1 flex-col gap-1">
        {itensMenu.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm transition-colors ${
              ativo(path, i.href)
                ? "bg-roxo-claro font-bold text-roxo"
                : "font-medium text-cinza hover:bg-zinc-50"
            }`}
          >
            <Icone i={i.icone} className="size-[18px]" />
            {i.rotulo}
            {i.href === "/clientes" && <span className="ml-auto">{badge}</span>}
          </Link>
        ))}
      </nav>
      <SeletorTema className="mb-2" />
      <form action={sair}>
        <button className="flex w-full items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm text-cinza/75 hover:bg-zinc-50">
          <LogOut className="size-[18px]" strokeWidth={2} aria-hidden /> Sair
        </button>
      </form>
    </aside>
  );
}

function Inferior({ path, badge }: Props) {
  const principais = itensMenu.filter((i) => i.celular);
  const maisAtivo = itensMenu.some((i) => !i.celular && ativo(path, i.href));
  return (
    <nav className="fixo-base fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 bg-superficie pb-[env(safe-area-inset-bottom)] md:hidden">
      {principais.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={`relative flex flex-col items-center gap-[3px] pt-2.5 pb-3 text-[11px] font-semibold ${
            ativo(path, i.href) ? "text-roxo" : "text-cinza/60"
          }`}
        >
          <Icone i={i.icone} className="size-[22px]" />
          {i.rotulo}
          {i.href === "/clientes" && <span className="absolute top-1 left-[calc(50%+6px)]">{badge}</span>}
        </Link>
      ))}
      <Link
        href="/mais"
        className={`flex flex-col items-center gap-[3px] pt-2.5 pb-3 text-[11px] font-semibold ${
          maisAtivo || path === "/mais" ? "text-roxo" : "text-cinza/60"
        }`}
      >
        <IconeMenu className="size-[22px]" strokeWidth={2} aria-hidden />
        Mais
      </Link>
    </nav>
  );
}

function LateralAtual({ badge }: ComBadge) {
  return <Lateral path={usePathname()} badge={badge} />;
}
function InferiorAtual({ badge }: ComBadge) {
  return <Inferior path={usePathname()} badge={badge} />;
}

// usePathname precisa de Suspense no Next 16; o fallback é o menu sem destaque
export function MenuLateral({ badge }: ComBadge) {
  return (
    <Suspense fallback={<Lateral path="" badge={null} />}>
      <LateralAtual badge={badge} />
    </Suspense>
  );
}

export function MenuInferior({ badge }: ComBadge) {
  return (
    <Suspense fallback={<Inferior path="" badge={null} />}>
      <InferiorAtual badge={badge} />
    </Suspense>
  );
}
