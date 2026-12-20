import { createClient } from "@/lib/supabase/server";

/** Público: o orçamento como foi enviado, aberto pelo botão do e-mail. Anota que foi visto. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  // o dono conferindo o próprio e-mail não conta
  const { data: sessao } = await supabase.auth.getUser();
  const { data: pdf } = await supabase.rpc("email_orcamento", { p_id: id, p_registrar: !sessao.user });
  if (!pdf) return new Response("Orçamento não encontrado. Fale com a SixLabs3D: (98) 98771-0974", { status: 404 });
  return new Response(Buffer.from(pdf, "base64"), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="orcamento-sixlabs3d.pdf"',
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
