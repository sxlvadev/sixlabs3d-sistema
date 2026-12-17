import Link from "next/link";
import { Suspense } from "react";
import { NovoPedido } from "./NovoPedido";
import { dadosFormPedido } from "../dados";
import { hojeISO, somarDias } from "../tipos";

async function Carregar() {
  const d = await dadosFormPedido();
  return <NovoPedido {...d} entregaPadrao={somarDias(hojeISO(), d.params.prazo_padrao_dias ?? 7)} />;
}

export default function NovoPedidoPage() {
  return (
    <div className="mx-auto max-w-[820px]">
      <div className="mb-4">
        <p className="mb-1 text-[13px] text-cinza/60">
          <Link href="/pedidos" className="font-semibold text-roxo">
            Pedidos
          </Link>{" "}
          / Novo
        </p>
        <h1 className="text-[26px] leading-tight font-extrabold tracking-tight md:text-3xl">Novo pedido</h1>
      </div>
      <Suspense fallback={<p className="text-sm text-cinza/60">Carregando...</p>}>
        <Carregar />
      </Suspense>
    </div>
  );
}
