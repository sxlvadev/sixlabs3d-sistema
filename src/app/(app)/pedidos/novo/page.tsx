import { Suspense } from "react";
import { Carregando } from "@/components/Carregando";
import { NovoPedido } from "./NovoPedido";
import { dadosFormPedido } from "../dados";
import { hojeISO, somarDias } from "../tipos";

async function Carregar() {
  const d = await dadosFormPedido();
  return <NovoPedido {...d} entregaPadrao={somarDias(hojeISO(), d.params.prazo_padrao_dias ?? 7)} />;
}

export default function NovoPedidoPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-xl font-bold">Novo pedido</h1>
      <Suspense fallback={<Carregando />}>
        <Carregar />
      </Suspense>
    </div>
  );
}
