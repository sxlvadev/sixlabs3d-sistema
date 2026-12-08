"use client";

import Link from "next/link";
import { useState } from "react";
import { formatarTelefone, linkWhatsApp } from "@/lib/format";
import type { Cliente } from "./FormCliente";

const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function ListaClientes({ clientes }: { clientes: Cliente[] }) {
  const [busca, setBusca] = useState("");
  const termo = normalizar(busca.trim());
  const filtrados = termo
    ? clientes.filter(
        (c) => normalizar(c.nome).includes(termo) || (c.whatsapp ?? "").includes(termo.replace(/\D/g, "") || "§"),
      )
    : clientes;

  return (
    <div className="space-y-3">
      <input
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar por nome ou telefone"
        className="w-full rounded-lg border border-zinc-300 bg-superficie px-3 py-2.5 outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20"
      />

      {filtrados.length === 0 && (
        <p className="rounded-lg bg-superficie p-8 text-center text-sm text-cinza/60 border border-linha">
          {clientes.length === 0 ? "Nenhum cliente cadastrado ainda." : "Nenhum cliente encontrado."}
        </p>
      )}

      <ul className="space-y-2">
        {filtrados.map((c) => {
          const wa = linkWhatsApp(c.whatsapp);
          return (
            <li key={c.id} className="flex items-center gap-3 rounded-lg bg-superficie p-3 border border-linha">
              <Link href={`/clientes/${c.id}`} className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {c.nome}
                  <span
                    className={`ml-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      c.tipo === "PJ" ? "bg-roxo-claro text-roxo" : "bg-zinc-100 text-cinza/70"
                    }`}
                  >
                    {c.tipo}
                  </span>
                </p>
                <p className="text-sm text-cinza/60">
                  {c.whatsapp ? formatarTelefone(c.whatsapp) : "Sem WhatsApp"}
                </p>
              </Link>
              {wa && (
                <a
                  href={wa}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-green-500 px-3 py-2 text-sm font-semibold text-white hover:bg-green-600"
                >
                  WhatsApp
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
