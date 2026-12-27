import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { rotuloMes, somarMeses } from "@/lib/meses";

const botao = "grid size-10 place-items-center rounded-md text-cinza/75 hover:bg-zinc-50";

/** ‹ dezembro de 2026 › — navega por ?mes= e não passa do mês atual */
export function SeletorMes({ rota, mes, atual }: { rota: string; mes: string; atual: string }) {
  return (
    <div className="flex items-center gap-1 rounded-lg bg-superficie p-[3px]">
      <Link href={`${rota}?mes=${somarMeses(mes, -1)}`} aria-label="Mês anterior" className={botao}>
        <ChevronLeft className="size-4" strokeWidth={2.5} />
      </Link>
      <span className="px-2 text-sm font-bold first-letter:uppercase">{rotuloMes(mes, true)}</span>
      {mes < atual ? (
        <Link href={`${rota}?mes=${somarMeses(mes, 1)}`} aria-label="Próximo mês" className={botao}>
          <ChevronRight className="size-4" strokeWidth={2.5} />
        </Link>
      ) : (
        <span className={`${botao} opacity-40`} aria-hidden>
          <ChevronRight className="size-4" strokeWidth={2.5} />
        </span>
      )}
    </div>
  );
}
