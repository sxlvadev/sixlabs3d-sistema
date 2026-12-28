import { ViewTransition } from "react";
import Link from "next/link";
import { BadgeLembretes } from "./clientes/lembretes/Badge";
import { Logo } from "@/components/Logo";
import { ChatAssistente } from "@/components/ChatAssistente";
import { MenuInferior, MenuLateral } from "@/components/Menu";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 bg-cinza-claro">
      <MenuLateral badge={<BadgeLembretes />} />
      {/* min-w-0: conteúdo largo (Kanban) rola dentro dele em vez de esticar a página */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="fixo-topo sticky top-0 z-10 flex items-center justify-center bg-superficie py-3 md:hidden">
          <Link href="/" aria-label="Ir para o início">
            <Logo width={130} height={45} />
          </Link>
        </header>
        {/* troca de tela: o conteúdo antigo se dissolve no novo (classe "tela" no globals.css) */}
        <ViewTransition default="tela">
          <main className="flex-1 px-4 pt-5 pb-28 md:px-10 md:pt-8 md:pb-24">{children}</main>
        </ViewTransition>
      </div>
      <ChatAssistente />
      <MenuInferior badge={<BadgeLembretes />} />
    </div>
  );
}
