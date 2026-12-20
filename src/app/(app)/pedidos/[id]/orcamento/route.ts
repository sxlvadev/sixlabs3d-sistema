import { createClient } from "@/lib/supabase/server";
import { gerarOrcamento } from "./gerar";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const r = await gerarOrcamento(await createClient(), id);
  if (!r) return new Response("Pedido não encontrado", { status: 404 });
  return new Response(new Uint8Array(r.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="orcamento-sixlabs3d-${r.numero}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
