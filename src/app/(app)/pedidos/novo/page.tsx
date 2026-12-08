import { Suspense } from "react";
import { FormPedido } from "../FormPedido";
import { dadosFormPedido } from "../dados";
import { hojeISO, somarDias } from "../tipos";

async function Carregar() {
  const d = await dadosFormPedido();
  return <FormPedido {...d} entregaPadrao={somarDias(hojeISO(), d.params.prazo_padrao_dias ?? 7)} />;
}

export default function NovoPedidoPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-xl font-bold">Novo pedido</h1>
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Carregar />
      </Suspense>
    </div>
  );
}
