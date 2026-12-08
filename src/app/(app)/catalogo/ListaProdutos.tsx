"use client";

import Link from "next/link";
import { useState } from "react";
import { formatarTempo } from "@/lib/custos";
import { reais } from "@/lib/format";
import { CATEGORIAS } from "./tipos";

export type ItemCatalogo = {
  id: string;
  nome: string;
  foto_url: string | null;
  categoria: string;
  material: string;
  peso_medio_g: number;
  tempo_medio_min: number;
  custo: number;
  preco: number;
  manual: boolean;
  ativo: boolean;
};

export function ListaProdutos({ itens }: { itens: ItemCatalogo[] }) {
  const [cat, setCat] = useState<string>("");
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLowerCase();
  const ativos = itens.filter((i) => i.ativo);
  const visiveis = ativos.filter(
    (i) => (!cat || i.categoria === cat) && (!termo || i.nome.toLowerCase().includes(termo)),
  );
  const arquivados = itens.filter((i) => !i.ativo);

  return (
    <div className="space-y-3">
      <input
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar produto"
        className="w-full rounded-lg border border-zinc-300 bg-superficie px-3 py-2.5 outline-none focus:border-roxo"
      />
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <Chip ativo={!cat} onClick={() => setCat("")}>Todos ({ativos.length})</Chip>
        {CATEGORIAS.map((c) => (
          <Chip key={c.valor} ativo={cat === c.valor} onClick={() => setCat(c.valor)}>
            {c.rotulo}
          </Chip>
        ))}
      </div>

      {visiveis.length === 0 && (
        <p className="rounded-lg bg-superficie p-8 text-center text-sm text-cinza/60 border border-linha">
          {ativos.length === 0 ? "Nenhum produto cadastrado ainda." : "Nada encontrado."}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {visiveis.map((p) => {
          const margem = p.preco > 0 ? Math.round(((p.preco - p.custo) / p.preco) * 100) : 0;
          return (
            <li key={p.id}>
              <Link href={`/catalogo/${p.id}`} className="block overflow-hidden rounded-lg bg-superficie hover:ring-2 hover:ring-roxo/20 border border-linha">
                <div className="flex aspect-square items-center justify-center bg-zinc-100">
                  {p.foto_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.foto_url} alt={p.nome} className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <span className="text-4xl">📦</span>
                  )}
                </div>
                <div className="p-2.5">
                  <p className="truncate text-sm font-semibold">{p.nome}</p>
                  <p className="text-xs text-cinza/60">
                    {p.material} · {Math.round(p.peso_medio_g)} g · {formatarTempo(p.tempo_medio_min)}
                  </p>
                  <div className="mt-1 flex items-end justify-between">
                    <span className="font-bold text-roxo">
                      {reais(p.preco)}
                      {p.manual && <span className="ml-1 text-[10px] font-normal text-cinza/50">manual</span>}
                    </span>
                    <span className={`text-[11px] ${margem < 30 ? "text-red-600" : "text-cinza/60"}`}>
                      custo {reais(p.custo)}
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {arquivados.length > 0 && (
        <details className="rounded-lg bg-superficie p-3 text-sm border border-linha">
          <summary className="cursor-pointer text-cinza/70">Produtos arquivados ({arquivados.length})</summary>
          <ul className="mt-2 space-y-1">
            {arquivados.map((p) => (
              <li key={p.id}>
                <Link href={`/catalogo/${p.id}`} className="text-roxo hover:underline">{p.nome}</Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-md px-3 py-1.5 text-sm ${ativo ? "bg-roxo text-white" : "border border-linha bg-superficie text-cinza"}`}
    >
      {children}
    </button>
  );
}
