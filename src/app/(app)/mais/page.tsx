import Link from "next/link";
import { itensMenu } from "@/lib/menu";
import { sair } from "@/app/login/actions";
import { LogOut } from "lucide-react";
import { Icone } from "@/components/Icone";
import { SeletorTema } from "@/components/SeletorTema";

export default function MaisPage() {
  return (
    <div className="mx-auto max-w-md space-y-2">
      <h1 className="mb-4 text-xl font-bold">Mais</h1>
      {itensMenu
        .filter((i) => !i.celular)
        .map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className="flex items-center gap-3 rounded-lg bg-superficie p-4 font-medium border border-linha"
          >
            <Icone i={i.icone} className="size-5 text-cinza/70" />
            {i.rotulo}
          </Link>
        ))}
      <div className="pt-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-cinza/55">Tema</p>
        <SeletorTema />
      </div>
      <form action={sair}>
        <button className="mt-4 w-full rounded-lg bg-superficie p-4 text-left font-medium text-red-600 border border-linha">
          <LogOut className="mr-2 inline size-5" strokeWidth={2} aria-hidden />Sair
        </button>
      </form>
    </div>
  );
}
