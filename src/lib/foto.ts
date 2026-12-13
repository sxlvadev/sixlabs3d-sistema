import { createClient } from "@/lib/supabase/client";

/** Reduz a foto no próprio celular (máx. 1200px, WebP) antes de enviar */
async function reduzir(arquivo: File): Promise<Blob> {
  const img = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1200 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * escala);
  canvas.height = Math.round(img.height * escala);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error("conversão"))), "image/webp", 0.85));
}

/** Envia a foto para o bucket público "produtos" e devolve o endereço dela */
export async function enviarFoto(arquivo: File): Promise<string> {
  const blob = await reduzir(arquivo);
  const caminho = `${crypto.randomUUID()}.webp`;
  const bucket = createClient().storage.from("produtos");
  const { error } = await bucket.upload(caminho, blob, { contentType: blob.type || "image/webp" });
  if (error) throw error;
  return bucket.getPublicUrl(caminho).data.publicUrl;
}
