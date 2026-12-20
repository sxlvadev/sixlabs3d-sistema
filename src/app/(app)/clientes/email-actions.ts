"use server";

import { revalidatePath } from "next/cache";
import { corpoEmail, enviarPeloGmail } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";
import { mudarOrcamento } from "../pedidos/funil-actions";
import { gerarOrcamento } from "../pedidos/[id]/orcamento/gerar";
import { EMAIL_VALIDO } from "./emails";

export async function enviarEmail(d: {
  clienteId: string | null;
  pedidoId: string | null;
  para: string;
  assunto: string;
  texto: string;
  anexar: boolean;
}): Promise<{ erro?: string }> {
  const para = String(d.para).trim().toLowerCase();
  const assunto = String(d.assunto).trim().slice(0, 150);
  const texto = String(d.texto).trim().slice(0, 5000);
  if (!EMAIL_VALIDO.test(para) || para.length > 254) return { erro: "Informe um e-mail válido." };
  if (!assunto || !texto) return { erro: "Escreva o assunto e a mensagem." };

  const supabase = await createClient();
  const orcamento = d.anexar && d.pedidoId ? await gerarOrcamento(supabase, d.pedidoId) : null;
  if (d.anexar && !orcamento) return { erro: "Não foi possível gerar o orçamento." };

  // grava antes: o id vai no link, e sem login o banco recusa e nada é enviado
  const { data, error } = await supabase
    .from("emails")
    .insert({ cliente_id: d.clienteId, pedido_id: d.pedidoId, para, assunto, texto, pdf: orcamento?.pdf.toString("base64") ?? null })
    .select("id")
    .single();
  if (error) return { erro: "Não foi possível registrar o e-mail. Nada foi enviado." };

  const erro = await enviarPeloGmail({
    para,
    assunto,
    ...corpoEmail({ id: data.id, texto, comOrcamento: !!orcamento }),
    anexo: orcamento ? { filename: `orcamento-sixlabs3d-${orcamento.numero}.pdf`, content: orcamento.pdf } : undefined,
  });
  if (erro) {
    await supabase.from("emails").delete().eq("id", data.id);
    return { erro };
  }
  // num orçamento em aberto, e-mail também é contato (nos outros pedidos não muda nada)
  if (d.pedidoId) await mudarOrcamento(d.pedidoId, "contato");
  revalidatePath("/clientes", "layout");
  if (d.pedidoId) revalidatePath(`/pedidos/${d.pedidoId}`);
  return {};
}
