"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCw } from "lucide-react";
import { Icone } from "@/components/Icone";

// Erro inesperado numa tela (ex.: Supabase fora do ar): mantém o menu e oferece tentar de novo
export default function ErroTela({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md pt-8">
      <div role="alert" className="rounded-lg border border-red-200 bg-superficie p-5">
        <p className="flex items-center gap-2 font-semibold text-red-700">
          <Icone i={AlertCircle} className="size-5" />
          Não foi possível carregar esta tela
        </p>
        <p className="mt-2 text-sm text-cinza/70">
          Pode ser a internet ou o banco de dados demorando a responder. Seus dados não foram alterados.
        </p>
        <button
          onClick={() => retry()}
          className="mt-4 flex min-h-11 items-center gap-2 rounded-md bg-roxo px-5 font-semibold text-white hover:bg-roxo-escuro"
        >
          <Icone i={RotateCw} className="size-4" /> Tentar de novo
        </button>
      </div>
    </div>
  );
}
