import Link from "next/link";
import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { lerConfiguracoes } from "@/lib/dados";
import { createClient } from "@/lib/supabase/server";
import { hojeISO } from "../pedidos/tipos";
import { lerFila, lerImpressoes } from "./dados";
import { ListaFila } from "./ListaFila";

async function Carregar() {
  const supabase = await createClient();
  const config = await lerConfiguracoes();
  const horasDia = Number(config.horas_impressao_dia) || 12;
  const hoje = hojeISO();
  const [fila, impressoes] = await Promise.all([lerFila(supabase, horasDia, hoje), lerImpressoes(supabase)]);
  return (
    <>
      <Cabecalho
        titulo="Fila de impressão"
        resumo={
          <>
            Contando {horasDia.toLocaleString("pt-BR")}h de impressora por dia ·{" "}
            <Link href="/configuracoes" className="font-semibold text-roxo">
              mudar
            </Link>
          </>
        }
      />
      {fila ? <ListaFila pedidos={fila} impressoes={impressoes} horasDia={horasDia} hoje={hoje} /> : <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar a fila.</p>}
    </>
  );
}

export default function FilaPage() {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Suspense
        fallback={
          <>
            <Cabecalho titulo="Fila de impressão" />
            <p className="carregando text-sm text-cinza/60">Carregando...</p>
          </>
        }
      >
        <Carregar />
      </Suspense>
    </div>
  );
}
