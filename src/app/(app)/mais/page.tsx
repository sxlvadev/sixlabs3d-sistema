import Link from "next/link";
import { itensMenu } from "@/lib/menu";
import { sair } from "@/app/login/actions";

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
            className="flex items-center gap-3 rounded-xl bg-white p-4 font-medium shadow-sm"
          >
            <span className="text-xl">{i.icone}</span>
            {i.rotulo}
          </Link>
        ))}
      <form action={sair}>
        <button className="mt-4 w-full rounded-xl bg-white p-4 text-left font-medium text-red-600 shadow-sm">
          ↩ Sair
        </button>
      </form>
    </div>
  );
}
