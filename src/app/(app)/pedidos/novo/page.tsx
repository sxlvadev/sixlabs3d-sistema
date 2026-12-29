import Link from "next/link";
import { Suspense } from "react";
import { NovoPedido } from "./NovoPedido";
import { dadosFormPedido } from "../dados";
import { hojeISO, somarDias } from "../tipos";

async function Carregar({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  const [{ cliente }, d] = await Promise.all([searchParams, dadosFormPedido()]);
  return <NovoPedido {...d} clienteInicial={cliente} entregaPadrao={somarDias(hojeISO(), d.params.prazo_padrao_dias ?? 7)} />;
}

export default function NovoPedidoPage({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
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
      <Suspense fallback={<p className="carregando text-sm text-cinza/60">Carregando...</p>}>
        <Carregar searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
