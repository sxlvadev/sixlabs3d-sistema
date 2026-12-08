import { readFile } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { createClient } from "@/lib/supabase/server";
import { lerConfiguracoes } from "@/lib/dados";
import { formatarCnpj, formatarTelefone } from "@/lib/format";
import { hojeISO, somarDias, totaisPedido } from "../../tipos";
import { DocumentoOrcamento } from "./Documento";

const br = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR");

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await createClient();
  const [{ data: p }, { data: itens }, config] = await Promise.all([
    supabase.from("pedidos").select("numero, data_entrega, desconto, observacoes, clientes(nome, whatsapp, cnpj)").eq("id", id).maybeSingle(),
    supabase.from("pedido_itens").select("descricao, quantidade, preco_unitario").eq("pedido_id", id).order("ordem"),
    lerConfiguracoes(),
  ]);
  if (!p) return new Response("Pedido não encontrado", { status: 404 });

  const lista = (itens ?? []).map((i) => ({ descricao: i.descricao, quantidade: i.quantidade, preco: Number(i.preco_unitario) }));
  const t = totaisPedido(
    lista.map((i) => ({ quantidade: i.quantidade, preco_unitario: i.preco, custo_unitario: 0 })),
    Number(p.desconto),
  );
  const cliente = p.clientes as unknown as { nome: string; whatsapp: string | null; cnpj: string | null } | null;
  const hoje = hojeISO();
  const validadeDias = Number(config.validade_orcamento_dias) || 15;

  const logo = await readFile(path.join(process.cwd(), "public", "marca", "logo-horizontal.png"));
  const doc = createElement(DocumentoOrcamento, {
    d: {
      numero: p.numero,
      emissao: br(hoje),
      validade: br(somarDias(hoje, validadeDias)),
      validadeDias,
      prazoDias: Number(config.prazo_padrao_dias) || 7,
      entrega: p.data_entrega ? br(p.data_entrega) : null,
      cliente: cliente
        ? {
            nome: cliente.nome,
            whatsapp: cliente.whatsapp ? formatarTelefone(cliente.whatsapp) : null,
            documento: cliente.cnpj ? formatarCnpj(cliente.cnpj) : null,
          }
        : null,
      itens: lista,
      subtotal: t.subtotal,
      desconto: Number(p.desconto),
      total: t.total,
      observacoes: p.observacoes?.trim() || null,
      logo,
    },
  }) as unknown as ReactElement<DocumentProps>;

  const pdf = await renderToBuffer(doc);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="orcamento-sixlabs3d-${p.numero}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
