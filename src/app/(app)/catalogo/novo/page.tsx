import { Suspense } from "react";
import { lerConfiguracoes, lerFilamentosResumo } from "@/lib/dados";
import { FormProduto } from "../FormProduto";

async function Carregar() {
  const [params, filamentos] = await Promise.all([lerConfiguracoes(), lerFilamentosResumo()]);
  return <FormProduto params={params} filamentos={filamentos} />;
}

export default function NovoProdutoPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-xl font-bold">Novo produto</h1>
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Carregar />
      </Suspense>
    </div>
  );
}
