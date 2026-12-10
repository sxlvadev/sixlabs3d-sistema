import { Logo } from "@/components/Logo";
import { ChatAssistente } from "@/components/ChatAssistente";
import { MenuInferior, MenuLateral } from "@/components/Menu";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 bg-cinza-claro">
      <MenuLateral />
      {/* min-w-0: conteúdo largo (Kanban) rola dentro dele em vez de esticar a página */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-center border-b border-zinc-200 bg-superficie py-3 md:hidden">
          <Logo width={130} height={45} />
        </header>
        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>
      </div>
      <ChatAssistente />
      <MenuInferior />
    </div>
  );
}
