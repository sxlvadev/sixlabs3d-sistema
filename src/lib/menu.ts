import { BarChart3, ClipboardList, Columns3, Home, Printer, Settings, Spool, Users, Wallet } from "lucide-react";

export const itensMenu = [
  { href: "/", rotulo: "Início", icone: Home, celular: true },
  { href: "/kanban", rotulo: "Kanban", icone: Columns3, celular: true },
  { href: "/pedidos", rotulo: "Pedidos", icone: ClipboardList, celular: true },
  { href: "/clientes", rotulo: "Clientes", icone: Users, celular: true },
  { href: "/filamentos", rotulo: "Filamento", icone: Spool, celular: false },
  { href: "/fila", rotulo: "Fila de impressão", icone: Printer, celular: false },
  { href: "/caixa", rotulo: "Caixa", icone: Wallet, celular: false },
  { href: "/relatorio", rotulo: "Relatório", icone: BarChart3, celular: false },
  { href: "/configuracoes", rotulo: "Configurações", icone: Settings, celular: false },
];
