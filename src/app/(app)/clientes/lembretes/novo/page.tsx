import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { createClient } from "@/lib/supabase/server";
import { hojeISO, somarDias } from "../../../pedidos/tipos";
import { FormLembrete } from "./FormLembrete";

type Busca = Promise<{ cliente?: string }>;

async function Carregar({ searchParams }: { searchParams: Busca }) {
  const { cliente } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("clientes").select("id, nome").order("nome");
  const hoje = hojeISO();
  return <FormLembrete clientes={data ?? []} cliente={cliente ?? null} hoje={hoje} amanha={somarDias(hoje, 1)} />;
}

export default function NovoLembretePage({ searchParams }: { searchParams: Busca }) {
  return (
    <div className="mx-auto max-w-xl">
      <Cabecalho titulo="Novo lembrete" />
      <Suspense fallback={<p className="carregando text-sm text-cinza/60">Carregando...</p>}>
        <Carregar searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
