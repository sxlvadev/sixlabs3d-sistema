import Image from "next/image";
import { ChatAssistente } from "@/components/ChatAssistente";
import { MenuInferior, MenuLateral } from "@/components/Menu";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-dvh flex-1 bg-cinza-claro">
      <MenuLateral />
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-center border-b border-zinc-200 bg-white py-3 md:hidden">
          <Image src="/marca/logo-horizontal.png" alt="SixLabs3D" width={130} height={45} />
        </header>
        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">{children}</main>
      </div>
      <ChatAssistente />
      <MenuInferior />
    </div>
  );
}
