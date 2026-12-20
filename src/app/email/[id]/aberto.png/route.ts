import { createClient } from "@/lib/supabase/server";

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

/** Público: imagem de 1 ponto dentro do e-mail; quando carrega, anota a abertura. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  await supabase.rpc("email_aberto", { p_id: id });
  return new Response(PIXEL, { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
}
