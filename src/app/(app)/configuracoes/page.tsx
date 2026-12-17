import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { createClient } from "@/lib/supabase/server";
import type { Configuracoes } from "@/lib/configuracoes";
import { FormConfiguracoes } from "./FormConfiguracoes";

async function CarregarConfiguracoes() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("configuracoes")
    .select("*")
    .eq("id", true)
    .single();

  if (error || !data) {
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
        Não foi possível carregar as configurações.
      </p>
    );
  }
  // numeric do Postgres chega como string em alguns casos
  const valores = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, typeof v === "string" && !isNaN(Number(v)) ? Number(v) : v]),
  ) as Configuracoes;

  return <FormConfiguracoes valores={valores} />;
}

export default function ConfiguracoesPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-xl font-bold">Configurações</h1>
      <p className="mb-4 text-sm text-cinza/70">
        Parâmetros usados no cálculo de custo, preço e alertas.
      </p>
      <Suspense fallback={<Carregando />}>
        <CarregarConfiguracoes />
      </Suspense>
    </div>
  );
}
