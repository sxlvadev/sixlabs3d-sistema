import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import type { Configuracoes } from "@/lib/configuracoes";
import { precoKgPara } from "@/lib/custos";
import { lerFilamentosResumo } from "@/lib/dados";
import { Cabecalho } from "@/components/Cabecalho";
import { FormConfiguracoes } from "./FormConfiguracoes";

async function CarregarConfiguracoes() {
  const supabase = await createClient();
  const [{ data, error }, rolos] = await Promise.all([
    supabase.from("configuracoes").select("*").eq("id", true).single(),
    lerFilamentosResumo(),
  ]);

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

  return <FormConfiguracoes valores={valores} precoKgPla={precoKgPara("PLA", null, rolos).precoKg} />;
}

export default function ConfiguracoesPage() {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Cabecalho titulo="Configurações" resumo="Usadas no custo, no preço sugerido, na fila e nos alertas" />
      <Suspense fallback={<p className="carregando text-sm text-cinza/60">Carregando...</p>}>
        <CarregarConfiguracoes />
      </Suspense>
    </div>
  );
}
