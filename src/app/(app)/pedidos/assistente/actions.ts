"use server";

import { revalidatePath } from "next/cache";
import { calcularCusto, precoKgPara } from "@/lib/custos";
import { soDigitos } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { dadosFormPedido } from "../dados";
import { CANAIS, hojeISO, roloPadrao, type ItemPedido, type Pedido } from "../tipos";

// Qualquer serviço compatível com a API da OpenAI (padrão: Google Gemini).
// Trocar de serviço = trocar as variáveis IA_URL, IA_MODELO e GEMINI_API_KEY/IA_API_KEY. Chave só no servidor.
const URL_IA = process.env.IA_URL || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const MODELO = process.env.IA_MODELO || "gemini-3.5-flash";
const RESERVAS = (process.env.IA_RESERVAS ?? "gemini-flash-latest,gemini-flash-lite-latest").split(",").map((s) => s.trim()).filter(Boolean);

export type Mensagem = { papel: "voce" | "assistente"; texto: string };

/** O que a IA devolve na ferramenta (com códigos curtos C1/P1 em vez dos ids) */
type Argumentos = {
  cliente: string | null;
  cliente_texto: string | null;
  cliente_whatsapp: string | null;
  canal: string;
  data_entrega: string | null;
  desconto: number;
  observacoes: string;
  itens: {
    produto: string | null;
    descricao: string;
    quantidade: number;
    preco_unitario: number | null;
    cores?: string[] | null;
    variacoes?: { quantidade: number; cores: string[] }[] | null;
  }[];
};

/** Pedido pronto para abrir no formulário */
export type Rascunho = { pedido: Pedido; itens: ItemPedido[]; avisos: string[] };

export type RespostaAssistente = { texto?: string; rascunho?: Rascunho; erro?: string };

const ferramenta = {
  type: "function",
  function: {
    name: "montar_pedido",
    description: "Entrega o pedido pronto para o dono conferir no formulário. Só chame quando tiver os itens (cliente é opcional).",
    parameters: {
      type: "object",
      properties: {
        cliente: { type: ["string", "null"], description: "código do cliente (ex.: C3), ou null se não está no cadastro" },
        cliente_texto: { type: ["string", "null"], description: "nome do cliente novo (fora do cadastro); o sistema cadastra" },
        cliente_whatsapp: { type: ["string", "null"], description: "WhatsApp do cliente novo com DDD, se o dono disse" },
        canal: { type: "string", enum: CANAIS.map((c) => c.valor) },
        data_entrega: { type: ["string", "null"], description: "YYYY-MM-DD" },
        desconto: { type: "number", description: "desconto em R$ sobre o total (converta % em reais)" },
        observacoes: { type: "string", description: "cores, personalização, endereço etc." },
        itens: {
          type: "array",
          items: {
            type: "object",
            properties: {
              produto: { type: ["string", "null"], description: "código do produto (ex.: P2), ou null para item avulso" },
              descricao: { type: "string" },
              quantidade: { type: "integer", minimum: 1 },
              preco_unitario: { type: ["number", "null"], description: "só se o dono disse um preço; senão null (usa o do catálogo)" },
              cores: {
                type: ["array", "null"],
                items: { type: "string" },
                description: "códigos dos rolos (F1...) quando TODAS as peças têm as mesmas cores; a primeira é a cor principal. Ex.: corpo preto e detalhe dourado = [F preto, F dourado]",
              },
              variacoes: {
                type: ["array", "null"],
                description: "peças iguais em cores diferentes; a soma das quantidades = quantidade do item",
                items: {
                  type: "object",
                  properties: {
                    quantidade: { type: "integer", minimum: 1 },
                    cores: { type: "array", items: { type: "string" }, description: "códigos dos rolos desta variação, na mesma ordem de partes" },
                  },
                  required: ["quantidade", "cores"],
                },
              },
            },
            required: ["produto", "descricao", "quantidade", "preco_unitario"],
          },
        },
      },
      required: ["cliente", "cliente_texto", "cliente_whatsapp", "canal", "data_entrega", "desconto", "observacoes", "itens"],
    },
  },
};

export async function conversarAssistente(mensagens: Mensagem[]): Promise<RespostaAssistente> {
  const chave = process.env.IA_API_KEY || process.env.GEMINI_API_KEY;
  if (!chave) return { erro: "Falta a chave da IA (GEMINI_API_KEY) nas variáveis de ambiente." };
  if (mensagens.length === 0 || mensagens.length > 40) return { erro: "Conversa inválida." };

  const d = await dadosFormPedido();
  const hoje = hojeISO();
  const rolosAtivos = d.filamentos.filter((f) => f.ativo);
  const diaSemana = new Date(hoje + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long" });

  const sistema = `Você é o assistente de pedidos da SixLabs3D (impressão 3D em São Luís-MA). Fala com o dono, em português, de forma curta e direta.
Objetivo: montar um pedido a partir do que ele disser e chamar a ferramenta montar_pedido.
Regras:
- Use SÓ os códigos (C1, P1...) das listas abaixo. Combine por aproximação (singular/plural, sem acento, palavras parciais): "chaveiros" casa com "Chaveiro X". Se só um item casa, use-o sem perguntar. Se mais de um casa, pergunte qual.
- Produto do catálogo já tem preço: NÃO pergunte preço dele.
- Cliente fora do cadastro: cliente null, cliente_texto com o nome e cliente_whatsapp se ele disse (o sistema cadastra o cliente sozinho). Antes, confira se não é um cliente do cadastro com nome parecido.
- Item que não está no catálogo: produto null (item avulso) e pergunte o preço se ele não disse.
- Datas relativas ("sexta", "semana que vem") viram YYYY-MM-DD a partir de hoje. Sem data: hoje + ${d.params.prazo_padrao_dias ?? 7} dias.
- Canal padrão: whatsapp. Desconto em %: converta para reais usando os preços.
- O que o pedido precisa: itens com quantidade (obrigatório), cliente, prazo de entrega, canal, desconto e observações (cores, personalização, endereço).
- Se a primeira mensagem não trouxer os itens, pergunte por eles. Depois dos itens, se faltar cliente ou prazo, pergunte UMA vez numa única mensagem curta listando o que falta (ex.: "Pra quem é e pra quando?"). Se ele disser que não tem ou mandar seguir, use os padrões (sem cliente, prazo padrão).
- Tendo itens e já tendo perguntado o que faltava, chame a ferramenta sem pedir confirmação.
- Nunca invente preços: sem preço dito, preco_unitario null.
- Cores: use SÓ os códigos de rolo (F1, F2...) da lista de filamentos, combinando pelo nome da cor (e marca, se ele disser). Se a cor não existe na lista, não invente: deixe de fora e coloque a cor nas observações.
  • Todas as peças com as mesmas cores: "cores" (primeira = cor principal da peça), variacoes null.
  • Peças iguais em cores diferentes (ex.: "3 guitarras, 1 amarela com branco e 2 pretas com dourado"): "variacoes" com a quantidade e as cores de cada uma, na mesma ordem de partes (ex.: [corpo, detalhe]); "cores" null. A quantidade do item é a soma.
  • Sem cor dita: cores e variacoes null. NÃO pergunte o peso de cada cor: o dono preenche no formulário.
Hoje: ${hoje} (${diaSemana}).
Canais: ${CANAIS.map((c) => c.valor).join(", ")}.
Clientes (código | nome):
${d.clientes.map((c, i) => `C${i + 1} | ${c.nome}`).join("\n") || "(nenhum)"}
Filamentos (código | material cor · marca):
${rolosAtivos.map((f, i) => `F${i + 1} | ${f.material} ${f.cor}${f.marca ? ` · ${f.marca}` : ""}`).join("\n") || "(nenhum)"}
Produtos (código | nome | preço R$):
${d.produtos.map((p, i) => `P${i + 1} | ${p.nome} | ${p.preco.toFixed(2)}`).join("\n") || "(nenhum)"}`;

  // tenta o modelo principal e, se estiver sobrecarregado/indisponível, os reservas
  const modelos = [...new Set([MODELO, ...RESERVAS])];
  let r: Response | null = null;
  for (const modelo of modelos) {
    try {
      r = await fetch(URL_IA, {
        method: "POST",
        headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: modelo,
          temperature: 0.2,
          tools: [ferramenta],
          tool_choice: "auto",
          messages: [
            { role: "system", content: sistema },
            ...mensagens.map((m) => ({ role: m.papel === "voce" ? "user" : "assistant", content: m.texto.slice(0, 4000) })),
          ],
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
    } catch {
      r = null;
      continue;
    }
    if (r.ok || ![404, 429, 500, 503].includes(r.status)) break;
    console.error("assistente IA", modelo, r.status, (await r.text()).slice(0, 300));
  }
  if (!r) return { erro: "Não consegui falar com a IA. Tente de novo." };
  if (r.status === 429) return { erro: "Limite grátis da IA atingido por agora. Espere um pouco e tente de novo." };
  if (r.status === 503) return { erro: "A IA está sobrecarregada agora. Tente de novo em instantes." };
  if (!r.ok) return { erro: `A IA respondeu com erro (${r.status}).` };

  const json = await r.json();
  const msg = json?.choices?.[0]?.message;
  const chamada = msg?.tool_calls?.find((t: { function?: { name?: string } }) => t.function?.name === "montar_pedido");
  if (!chamada) return { texto: String(msg?.content ?? "").trim() || "Pode repetir?" };

  let a: Argumentos;
  try {
    a = JSON.parse(chamada.function.arguments);
  } catch {
    return { erro: "O assistente mandou um pedido mal formado. Tente de novo." };
  }

  // código curto -> registro (ignora códigos que não existem)
  const pelo = <T,>(lista: T[], prefixo: string, cod: string | null) => {
    const m = /^([A-Z])(\d+)$/i.exec(String(cod ?? "").trim());
    return m && m[1].toUpperCase() === prefixo ? lista[Number(m[2]) - 1] : undefined;
  };
  let cliente: { id: string; nome: string } | undefined = pelo(d.clientes, "C", a.cliente);
  const rolos = d.filamentos.filter((f) => f.ativo);
  const avisos: string[] = [];
  const nomeNovo = String(a.cliente_texto ?? "").trim().slice(0, 120);
  if (!cliente && nomeNovo) {
    // mesmo nome já cadastrado (sem diferenciar maiúsculas/acentos)? usa ele em vez de duplicar
    const chave = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
    cliente = d.clientes.find((c) => chave(c.nome) === chave(nomeNovo));
    if (!cliente) {
      const zap = soDigitos(String(a.cliente_whatsapp ?? ""));
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("clientes")
        .insert({ nome: nomeNovo, tipo: "PF", whatsapp: zap.length >= 10 && zap.length <= 13 ? zap : null })
        .select("id, nome")
        .single();
      if (error || !data) avisos.push(`Não consegui cadastrar "${nomeNovo}": escolha o cliente ou toque em + Novo.`);
      else {
        cliente = data;
        avisos.push(`Cliente "${nomeNovo}" cadastrado agora.`);
        revalidatePath("/clientes");
        revalidatePath("/pedidos/novo");
      }
    }
  }

  // cores ditas pelo dono (códigos F1...) -> rolos; pesos das cores extras ficam para o formulário
  const rolo = (cod: string) => pelo(rolosAtivos, "F", cod)?.id ?? null;
  const comCores = (item: ItemPedido, i: Argumentos["itens"][number]): ItemPedido => {
    const vars = (i.variacoes ?? [])
      .map((v) => ({ quantidade: Math.max(0, Math.round(Number(v.quantidade) || 0)), ids: (v.cores ?? []).map(rolo) }))
      .filter((v) => v.quantidade > 0 && v.ids.some(Boolean));
    if (vars.length > 1) {
      const partes = Math.max(...vars.map((v) => v.ids.length));
      if (partes > 1) avisos.push(`"${item.descricao}": preencha o peso de cada cor.`);
      if (vars.some((v) => !v.ids[0])) avisos.push(`"${item.descricao}": escolha o rolo da cor principal de cada variação.`);
      return {
        ...item,
        quantidade: vars.reduce((s, v) => s + v.quantidade, 0),
        filamento_id: vars[0].ids[0] ?? item.filamento_id,
        cores: Array.from({ length: partes - 1 }, (_, k) => ({ filamento_id: vars[0].ids[k + 1] ?? null, peso_g: 0 })),
        variacoes: vars.map((v) => ({ filamento_id: v.ids[0] ?? null, quantidade: v.quantidade, extras: Array.from({ length: partes - 1 }, (_, k) => v.ids[k + 1] ?? null) })),
      };
    }
    const ids = (vars.length === 1 ? vars[0].ids : (i.cores ?? []).map(rolo)).filter(Boolean) as string[];
    if (!ids.length) return item;
    if (ids.length > 1) avisos.push(`"${item.descricao}": preencha o peso de cada cor.`);
    return { ...item, filamento_id: ids[0], cores: ids.slice(1).map((id) => ({ filamento_id: id, peso_g: 0 })) };
  };

  const itens: ItemPedido[] = (a.itens ?? []).flatMap((i, n): ItemPedido[] => {
    const quantidade = Math.max(1, Math.round(Number(i.quantidade) || 1));
    const precoDito = i.preco_unitario == null ? null : Math.max(0, Number(i.preco_unitario) || 0);
    const prod = pelo(d.produtos, "P", i.produto);
    if (!prod) {
      const descricao = String(i.descricao ?? "").trim();
      if (!descricao) return [];
      if (precoDito == null) avisos.push(`"${descricao}" é avulso e está sem preço: preencha o R$/un.`);
      return [comCores({ chave: `a${n}`, produto_id: null, descricao, quantidade, preco_unitario: precoDito ?? 0, peso_g: 0, tempo_min: 0, tempo_acabamento_min: 0, filamento_id: null, cores: [], purga_g: 0, variacoes: [], custo_unitario: 0 }, i)];
    }
    const filamento_id = roloPadrao(prod, rolos);
    const semRolo = !filamento_id && !(i.cores?.length || i.variacoes?.length);
    if (semRolo && prod.peso_medio_g > 0) avisos.push(`"${prod.nome}": escolha o rolo (cor), senão o filamento não sai do estoque.`);
    const { precoKg } = precoKgPara(prod.material, filamento_id, d.filamentos);
    const custo = calcularCusto(
      { peso_g: prod.peso_medio_g, tempo_min: prod.tempo_medio_min, tempo_acabamento_min: prod.tempo_acabamento_min, preco_kg: precoKg },
      d.params,
    ).total;
    return [comCores({
      chave: `p${n}`,
      produto_id: prod.id,
      descricao: prod.nome,
      quantidade,
      preco_unitario: precoDito ?? prod.preco,
      peso_g: prod.peso_medio_g,
      tempo_min: prod.tempo_medio_min,
      tempo_acabamento_min: prod.tempo_acabamento_min,
      filamento_id,
      cores: [],
      purga_g: 0,
      variacoes: [],
      custo_unitario: custo,
    }, i)];
  });

  const pedido: Pedido = {
    id: "",
    numero: 0,
    cliente_id: cliente?.id ?? null,
    status: "orcamento",
    canal: (CANAIS.find((c) => c.valor === a.canal)?.valor ?? "whatsapp"),
    data_entrega: /^\d{4}-\d{2}-\d{2}$/.test(a.data_entrega ?? "") ? a.data_entrega : null,
    observacoes: String(a.observacoes ?? ""),
    desconto: Math.max(0, Number(a.desconto) || 0),
    baixa_estoque_feita: false,
  };
  return { rascunho: { pedido, itens, avisos } };
}
