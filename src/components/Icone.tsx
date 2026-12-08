import type { LucideIcon } from "lucide-react";

/** Ícone de traço único (lucide), traço 2 em todo o sistema (acompanha texto médio/semibold) */
export function Icone({ i: I, className = "size-4" }: { i: LucideIcon; className?: string }) {
  return <I className={className} strokeWidth={2} aria-hidden />;
}
