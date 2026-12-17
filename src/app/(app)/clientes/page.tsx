import Link from "next/link";
import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { createClient } from "@/lib/supabase/server";
import { ListaClientes } from "./ListaClientes";
import type { Cliente } from "./FormCliente";

async function Carregar() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("clientes")
    .select("id, nome, whatsapp, tipo, cnpj, observacoes")
    .order("nome");
  if (error) {
    return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar clientes.</p>;
  }
  return <ListaClientes clientes={(data ?? []) as Cliente[]} />;
}

export default function ClientesPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Clientes</h1>
        <Link
          href="/clientes/novo"
          className="rounded-lg bg-roxo px-4 py-2 text-sm font-semibold text-white hover:bg-roxo-escuro"
        >
          + Novo
        </Link>
      </div>
      <Suspense fallback={<Carregando />}>
        <Carregar />
      </Suspense>
    </div>
  );
}
