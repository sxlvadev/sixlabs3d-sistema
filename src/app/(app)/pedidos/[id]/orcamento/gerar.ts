import { readFile } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import type { createClient } from "@/lib/supabase/server";
import { lerConfiguracoes } from "@/lib/dados";
import { formatarCnpj, formatarTelefone } from "@/lib/format";
import { descreverCores, hojeISO, somarDias, totaisPedido } from "../../tipos";
import { DocumentoOrcamento } from "./Documento";

type ItemOrcamento = {
  descricao: string;
  quantidade: number;
  preco_unitario: number;
  peso_g: number;
  filamento_id: string | null;
  cores?: { filamento_id: string | null; peso_g: number }[] | null;
  variacoes?: { filamento_id: string | null; quantidade: number; extras?: (string | null)[] }[] | null;
};

/** Itens com as cores; se o banco ainda não tem as colunas de cores (migrações 0007/0009), sem elas */
async function lerItens(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  const ler = (colunas: string) => supabase.from("pedido_itens").select(colunas).eq("pedido_id", id).order("ordem");
  const basicas = "descricao, quantidade, preco_unitario, peso_g, filamento_id";
  let r = await ler(`${basicas}, cores, variacoes`);
  if (r.error) r = await ler(basicas);
  return { data: r.data as unknown as ItemOrcamento[] | null };
}

const br = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR");

/** PDF do orçamento; null se o pedido não existe. Usado no download e no anexo do e-mail. */
export async function gerarOrcamento(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  const [{ data: p }, { data: itens }, config, { data: rolos }] = await Promise.all([
    supabase.from("pedidos").select("numero, data_entrega, desconto, observacoes, clientes(nome, whatsapp, cnpj)").eq("id", id).maybeSingle(),
    lerItens(supabase, id),
    lerConfiguracoes(),
    supabase.from("filamentos").select("id, cor"),
  ]);
  if (!p) return null;

  const corDe = new Map((rolos ?? []).map((r) => [r.id, r.cor as string]));
  const lista = (itens ?? []).map((i) => ({
    descricao: i.descricao,
    cores: descreverCores(i, (fid) => corDe.get(fid)),
    quantidade: i.quantidade,
    preco: Number(i.preco_unitario),
  }));
  const t = totaisPedido(
    lista.map((i) => ({ quantidade: i.quantidade, preco_unitario: i.preco, custo_unitario: 0 })),
    Number(p.desconto),
  );
  const cliente = p.clientes as unknown as { nome: string; whatsapp: string | null; cnpj: string | null } | null;
  const hoje = hojeISO();
  const validadeDias = Number(config.validade_orcamento_dias) || 15;

  const logo = await readFile(path.join(process.cwd(), "public", "marca", "logo-horizontal.png"));
  // QR fixo: chave CNPJ, sem valor. Trocou a chave? Gerar outra imagem e mudar o texto em Documento.tsx
  const pixQr = await readFile(path.join(process.cwd(), "assets", "pix-qr.png"));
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
      pixQr,
    },
  }) as unknown as ReactElement<DocumentProps>;

  return { numero: p.numero as number, pdf: await renderToBuffer(doc) };
}
