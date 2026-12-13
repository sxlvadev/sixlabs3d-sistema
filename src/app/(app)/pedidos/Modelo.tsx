"use client";

import { useState } from "react";
import { Camera, ExternalLink } from "lucide-react";
import { enviarFoto } from "@/lib/foto";
import { linkSeguro, type ItemPedido } from "./tipos";

/** Foto e link do modelo do item (só para uso interno: não saem no PDF) */
export function Modelo({ item, onMudar }: { item: ItemPedido; onMudar: (m: Partial<Pick<ItemPedido, "foto_url" | "link_modelo">>) => void }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const link = linkSeguro(item.link_modelo);

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const entrada = e.target;
    const arquivo = entrada.files?.[0];
    if (!arquivo) return;
    setErro("");
    setEnviando(true);
    try {
      onMudar({ foto_url: await enviarFoto(arquivo) });
    } catch {
      setErro("Não foi possível enviar a foto.");
    } finally {
      setEnviando(false);
      entrada.value = "";
    }
  }

  return (
    <div className="mt-2">
      <div className="flex items-center gap-2">
        {item.foto_url ? (
          <span className="relative mr-1 shrink-0">
            <a href={item.foto_url} target="_blank" rel="noopener noreferrer" aria-label="Abrir foto do modelo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.foto_url} alt="Foto do modelo" className="size-14 rounded-lg border border-linha object-cover" />
            </a>
            <button type="button" onClick={() => onMudar({ foto_url: null })} aria-label="Remover foto" className="absolute -top-3 -right-3 grid size-8 place-items-center">
              <span className="grid size-5 place-items-center rounded-full bg-red-600 text-[10px] font-bold text-white">✕</span>
            </button>
          </span>
        ) : (
          <label className="flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 px-3 text-sm font-medium text-roxo focus-within:outline-2 focus-within:outline-roxo">
            <Camera className="size-4" strokeWidth={2} aria-hidden />
            {enviando ? "Enviando..." : "Foto"}
            <input type="file" accept="image/*" onChange={escolher} disabled={enviando} className="sr-only" />
          </label>
        )}
        <input
          type="text"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          value={item.link_modelo ?? ""}
          onChange={(e) => onMudar({ link_modelo: e.target.value || null })}
          placeholder="Link do modelo"
          aria-label="Link do modelo"
          className="min-h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-superficie px-2 text-base outline-none focus:border-roxo md:text-sm"
        />
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Abrir modelo" className="grid size-11 shrink-0 place-items-center rounded-lg bg-roxo-claro text-roxo">
            <ExternalLink className="size-4" strokeWidth={2} aria-hidden />
          </a>
        )}
      </div>
      {erro && (
        <p role="alert" className="mt-1 text-xs text-red-600">
          {erro}
        </p>
      )}
    </div>
  );
}
