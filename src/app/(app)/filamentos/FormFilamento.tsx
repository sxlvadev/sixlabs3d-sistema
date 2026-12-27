"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { salvarFilamento } from "./actions";
import { Pagou } from "./Pagou";
import { MATERIAIS, type Filamento } from "./tipos";

const campo =
  "mt-1 w-full rounded-lg border border-zinc-300 bg-superficie px-3 py-2.5 outline-none focus:border-roxo focus:ring-2 focus:ring-roxo/20";

export function FormFilamento({ filamento }: { filamento?: Filamento }) {
  const [estado, acao, salvando] = useActionState(salvarFilamento, {});
  const [preco, setPreco] = useState(String(filamento?.preco_kg ?? ""));
  const [gramas, setGramas] = useState("1000");

  return (
    <form action={acao} className="space-y-4 rounded-lg bg-superficie p-4 md:p-6 border border-linha">
      {filamento && <input type="hidden" name="id" value={filamento.id} />}

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">
          Material *
          <input name="material" list="materiais" required defaultValue={filamento?.material ?? "PLA"} className={campo} />
          <datalist id="materiais">
            {MATERIAIS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </label>
        <label className="block text-sm font-medium">
          Marca
          <input name="marca" placeholder="Bambu, Voolt..." defaultValue={filamento?.marca ?? ""} className={campo} />
        </label>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <label className="block text-sm font-medium">
          Cor *
          <input name="cor" required placeholder="Preto, Roxo..." defaultValue={filamento?.cor} className={campo} />
        </label>
        <label className="block text-sm font-medium">
          Amostra
          <input
            name="cor_hex"
            type="color"
            defaultValue={filamento?.cor_hex ?? "#7137c8"}
            className="mt-1 h-[46px] w-16 cursor-pointer rounded-lg border border-zinc-300 bg-superficie p-1"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">
          Preço por kg (R$) *
          <input name="preco_kg" type="number" step="0.01" min="0" inputMode="decimal" required value={preco} onChange={(e) => setPreco(e.target.value)} className={campo} />
        </label>
        {filamento ? (
          <div className="text-sm">
            <span className="font-medium">Estoque</span>
            <p className="mt-1 rounded-lg bg-zinc-100 px-3 py-2.5">{Math.round(filamento.gramas_restantes)} g</p>
            <span className="text-xs text-cinza/60">Altere pelo ajuste abaixo</span>
          </div>
        ) : (
          <label className="block text-sm font-medium">
            Gramas no rolo
            <input name="gramas_restantes" type="number" step="1" min="0" inputMode="numeric" value={gramas} onChange={(e) => setGramas(e.target.value)} className={campo} />
          </label>
        )}
      </div>

      {!filamento && <Pagou sugestao={(Number(preco) * Number(gramas)) / 1000} />}

      {estado.erro && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</p>}

      <div className="flex gap-2">
        <button disabled={salvando} className="flex-1 rounded-lg bg-roxo py-3 font-semibold text-white hover:bg-roxo-escuro disabled:opacity-60 md:flex-none md:px-8">
          {salvando ? "Salvando..." : "Salvar"}
        </button>
        <Link href="/filamentos" className="rounded-lg border border-zinc-300 px-5 py-3 font-medium">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
