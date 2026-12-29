import Link from "next/link";
import { Plus } from "lucide-react";

/** Topo das telas: título grande, uma linha de resumo e a ação principal à direita. */
export function Cabecalho({
  titulo,
  resumo,
  antes,
  children,
}: {
  titulo: string;
  resumo?: React.ReactNode;
  /** linha pequena em caixa-alta acima do título (ex.: a data no Painel) */
  antes?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="cabecalho mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {antes && <p className="mb-1 text-xs font-semibold tracking-wider text-cinza/60 uppercase">{antes}</p>}
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight md:text-3xl">{titulo}</h1>
        {resumo && <p className="mt-1 text-[13px] text-cinza/60">{resumo}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

/** Botão "+ Novo" do topo das telas (por padrão, novo pedido) */
export function BotaoNovo({ href = "/pedidos/novo", rotulo = "Pedido" }: { href?: string; rotulo?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-roxo px-4 text-sm font-bold whitespace-nowrap text-white hover:bg-roxo-escuro"
    >
      <Plus className="size-4" strokeWidth={2.5} aria-hidden />
      {rotulo}
    </Link>
  );
}

/** Título de bloco: caixa-alta pequena, como no design */
export function TituloBloco({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 className={`flex items-center justify-between gap-3 px-4 pt-3.5 pb-1.5 text-xs font-bold tracking-wider text-cinza/75 uppercase ${className}`}>
      {children}
    </h2>
  );
}
