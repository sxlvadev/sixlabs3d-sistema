import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { FormCliente, type Cliente } from "../../FormCliente";

async function Carregar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("clientes")
    .select("id, nome, whatsapp, email, tipo, cnpj, observacoes")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  return <FormCliente cliente={data as Cliente} />;
}

export default function EditarClientePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-4 text-xl font-bold">Editar cliente</h1>
      <Suspense fallback={<p className="carregando text-sm text-cinza/60">Carregando...</p>}>
        <Carregar params={params} />
      </Suspense>
    </div>
  );
}
