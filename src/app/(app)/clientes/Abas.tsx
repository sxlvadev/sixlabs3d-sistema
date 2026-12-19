import Link from "next/link";
import { BadgeLembretes } from "./lembretes/Badge";

const ABAS = [
  { href: "/clientes", rotulo: "Funil" },
  { href: "/clientes/lista", rotulo: "Clientes" },
  { href: "/clientes/lembretes", rotulo: "Lembretes" },
];

export function Abas({ atual }: { atual: (typeof ABAS)[number]["href"] }) {
  return (
    <nav aria-label="Seções de clientes" className="mb-4 flex gap-0.5 rounded-xl bg-superficie p-1 md:w-fit">
      {ABAS.map((a) => (
        <Link
          key={a.href}
          href={a.href}
          aria-current={a.href === atual ? "page" : undefined}
          className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 md:px-[18px] text-sm ${
            a.href === atual ? "bg-roxo-claro font-bold text-roxo" : "font-semibold text-cinza/75 hover:text-cinza"
          }`}
        >
          {a.rotulo}
          {a.href === "/clientes/lembretes" && <BadgeLembretes />}
        </Link>
      ))}
    </nav>
  );
}
