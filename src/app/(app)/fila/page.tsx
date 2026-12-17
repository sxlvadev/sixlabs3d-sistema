import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import CardImpressora from "@/components/CardImpressora";
import { lerConfiguracoes } from "@/lib/dados";
import { createClient } from "@/lib/supabase/server";
import { hojeISO } from "../pedidos/tipos";
import { lerFila } from "./dados";
import { ListaFila } from "./ListaFila";

async function Carregar() {
  const supabase = await createClient();
  const config = await lerConfiguracoes();
  const horasDia = Number(config.horas_impressao_dia) || 12;
  const fila = await lerFila(supabase, horasDia, hojeISO());
  if (!fila) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar a fila.</p>;
  return <ListaFila fila={fila} horasDia={horasDia} />;
}

export default function FilaPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-xl font-bold">Fila de impressão</h1>
      <CardImpressora />
      <Suspense fallback={<Carregando />}>
        <Carregar />
      </Suspense>
    </div>
  );
}
