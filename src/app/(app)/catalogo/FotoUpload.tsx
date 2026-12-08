"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Reduz a foto no próprio celular (máx. 1200px, WebP) antes de enviar */
async function reduzir(arquivo: File): Promise<Blob> {
  const img = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1200 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error("conversão"))), "image/webp", 0.85),
  );
}

export function FotoUpload({ inicial }: { inicial: string | null }) {
  const [url, setUrl] = useState(inicial ?? "");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    setErro("");
    setEnviando(true);
    try {
      const blob = await reduzir(arquivo);
      const caminho = `${crypto.randomUUID()}.webp`;
      const supabase = createClient();
      const { error } = await supabase.storage
        .from("produtos")
        .upload(caminho, blob, { contentType: "image/webp" });
      if (error) throw error;
      setUrl(supabase.storage.from("produtos").getPublicUrl(caminho).data.publicUrl);
    } catch {
      setErro("Não foi possível enviar a foto.");
    } finally {
      setEnviando(false);
      e.target.value = "";
    }
  }

  return (
    <div className="text-sm">
      <span className="font-medium">Foto</span>
      <input type="hidden" name="foto_url" value={url} />
      <div className="mt-1 flex items-center gap-3">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-300 bg-zinc-50">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="Foto do produto" className="h-full w-full object-cover" />
          ) : (
            <span className="text-3xl">📷</span>
          )}
        </div>
        <div className="space-y-1">
          <label className="inline-block cursor-pointer rounded-lg bg-roxo-claro px-3 py-2 font-medium text-roxo">
            {enviando ? "Enviando..." : url ? "Trocar foto" : "Escolher foto"}
            <input type="file" accept="image/*" onChange={escolher} disabled={enviando} className="sr-only" />
          </label>
          {url && (
            <button type="button" onClick={() => setUrl("")} className="block text-xs text-red-600">
              Remover foto
            </button>
          )}
          {erro && <p className="text-xs text-red-600">{erro}</p>}
        </div>
      </div>
    </div>
  );
}
