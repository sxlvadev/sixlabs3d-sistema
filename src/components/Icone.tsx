import type { LucideIcon } from "lucide-react";

/** Ícone de traço único (lucide), 1.75 de espessura em todo o sistema */
export function Icone({ i: I, className = "size-4" }: { i: LucideIcon; className?: string }) {
  return <I className={className} strokeWidth={1.75} aria-hidden />;
}
