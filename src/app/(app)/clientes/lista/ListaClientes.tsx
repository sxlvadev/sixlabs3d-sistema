"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageCircle, Search } from "lucide-react";
import { formatarTelefone, iniciais, linkWhatsApp, reais } from "@/lib/format";
import { Apagar } from "@/components/Apagar";
import { apagarCliente } from "../actions";
import type { Cliente } from "../FormCliente";

export type ResumoCliente = { pedidos: number; orcamentos: number; total: number; ultimo: string };

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const contagem = (r?: ResumoCliente) =>
  !r ? "—" : r.pedidos ? `${r.pedidos} ${r.pedidos === 1 ? "pedido" : "pedidos"}` : `${r.orcamentos} ${r.orcamentos === 1 ? "orçamento" : "orçamentos"}`;

const colunas = "lg:grid-cols-[minmax(0,1.6fr)_150px_90px_120px_110px_44px_40px]";

export function ListaClientes({ clientes, resumo }: { clientes: Cliente[]; resumo: Record<string, ResumoCliente> }) {
  const [busca, setBusca] = useState("");
  const termo = normalizar(busca.trim());
  const filtrados = termo
    ? clientes.filter(
        (c) => normalizar(c.nome).includes(termo) || (c.whatsapp ?? "").includes(termo.replace(/\D/g, "") || "§"),
      )
    : clientes;

  return (
    <div className="space-y-4">
      <label className="flex min-h-11 items-center gap-2 rounded-md bg-superficie px-3 text-cinza/60 focus-within:ring-2 focus-within:ring-roxo/30">
        <Search className="size-4 shrink-0" strokeWidth={2} aria-hidden />
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome ou WhatsApp"
          aria-label="Buscar cliente"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-cinza outline-none"
        />
      </label>

      {filtrados.length === 0 ? (
        <p className="rounded-xl bg-superficie p-8 text-center text-sm text-cinza/60">
          {clientes.length === 0 ? "Nenhum cliente cadastrado ainda." : "Nenhum cliente encontrado."}
        </p>
      ) : (
        <section className="rounded-xl bg-superficie py-1.5">
          <div className={`hidden gap-3 px-4 pt-2 pb-1.5 text-[11px] font-bold tracking-wider text-cinza/60 uppercase lg:grid ${colunas}`}>
            <span>Cliente</span>
            <span>WhatsApp</span>
            <span>Pedidos</span>
            <span>Total</span>
            <span>Último</span>
            <span />
            <span />
          </div>
          <ul>
            {filtrados.map((c, i) => {
              const wa = linkWhatsApp(c.whatsapp);
              const r = resumo[c.id];
              return (
                <li key={c.id} className={`flex items-center gap-3 px-4 py-2.5 lg:grid ${colunas}`}>
                  <Link href={`/clientes/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-extrabold ${i % 2 ? "bg-zinc-100" : "bg-roxo-claro text-roxo"}`}
                      aria-hidden
                    >
                      {iniciais(c.nome)}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold">{c.nome}</span>
                        {c.tipo === "PJ" && <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-extrabold bg-roxo-claro text-roxo">PJ</span>}
                      </span>
                      {/* no celular, os números vão embaixo do nome */}
                      <span className="block truncate text-xs text-cinza/60 lg:hidden">
                        {[c.whatsapp ? formatarTelefone(c.whatsapp) : "", contagem(r), r?.total ? reais(r.total) : ""].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </Link>
                  <span className="hidden text-[13px] text-cinza/75 lg:block">{c.whatsapp ? formatarTelefone(c.whatsapp) : "—"}</span>
                  <span className="hidden text-[13px] lg:block">{contagem(r)}</span>
                  <b className="hidden text-[13px] lg:block">{r?.total ? reais(r.total) : "—"}</b>
                  <span className="hidden text-xs text-cinza/60 lg:block">{r?.ultimo ?? "—"}</span>
                  {wa ? (
                    <a
                      href={wa}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Abrir WhatsApp de ${c.nome}`}
                      className="grid size-10 shrink-0 place-items-center rounded-md text-roxo hover:bg-roxo-claro"
                    >
                      <MessageCircle className="size-[18px]" strokeWidth={2} aria-hidden />
                    </a>
                  ) : (
                    <span className="size-10 shrink-0 max-lg:hidden" aria-hidden />
                  )}
                  <div className="max-lg:-ml-2">
                    <Apagar
                      nome={c.nome}
                      detalhe="As notas, os lembretes e os e-mails deste cliente vão junto."
                      impedido={r && `Este cliente tem ${r.pedidos + r.orcamentos === 1 ? "1 pedido ou orçamento" : `${r.pedidos + r.orcamentos} pedidos e orçamentos`} no sistema. Apague antes, na tela Pedidos.`}
                      acao={() => apagarCliente(c.id)}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
