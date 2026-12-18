"use server";

import { revalidatePath } from "next/cache";
import { soDigitos } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { dadosFormPedido } from "../dados";
import { lerTempo } from "@/lib/tempo";
import { CANAIS, STATUS, chaveNome, hojeISO, linkSeguro, type ItemPedido, type Pedido } from "../tipos";

// Qualquer serviço compatível com a API da OpenAI (padrão: Google Gemini).
// Trocar de serviço = trocar as variáveis IA_URL, IA_MODELO e GEMINI_API_KEY/IA_API_KEY. Chave só no servidor.
const URL_IA = process.env.IA_URL || "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const MODELO = process.env.IA_MODELO || "gemini-3.5-flash";
const RESERVAS = (process.env.IA_RESERVAS ?? "gemini-flash-latest,gemini-flash-lite-latest").split(",").map((s) => s.trim()).filter(Boolean);

export type Mensagem = { papel: "voce" | "assistente"; texto: string };

/** O que a IA devolve na ferramenta (com códigos curtos C1/F1 em vez dos ids) */
type Argumentos = {
  cliente: string | null;
  cliente_texto: string | null;
  cliente_whatsapp: string | null;
  canal: string;
  data_entrega: string | null;
  desconto: number;
  observacoes: string;
  status?: string | null;
  pagamento_informado?: number | null;
  itens: {
    descricao: string;
    quantidade: number;
    preco_unitario: number | null;
    link_modelo?: string | null;
    peso_g?: number | null;
    pesos_cores?: number[] | null;
    tempo_impressao?: string | null;
    tempo_acabamento?: string | null;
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
    description: "Entrega o pedido pronto para o dono conferir no formulário. Chame assim que houver pelo menos um item, com tudo o que foi dito.",
    parameters: {
      type: "object",
      properties: {
        cliente: { type: ["string", "null"], description: "código do cliente (ex.: C3), ou null se não está no cadastro" },
        cliente_texto: { type: ["string", "null"], description: "nome do cliente novo (fora do cadastro); o sistema cadastra" },
        cliente_whatsapp: { type: ["string", "null"], description: "WhatsApp do cliente novo com DDD, se o dono disse" },
        canal: { type: "string", enum: CANAIS.map((c) => c.valor) },
        data_entrega: { type: ["string", "null"], description: "YYYY-MM-DD" },
        desconto: { type: "number", description: "desconto em R$ sobre o total (converta % em reais)" },
        observacoes: { type: "string", description: "personalização, endereço, embalagem; sai no PDF do cliente" },
        status: { type: "string", enum: STATUS.slice(0, 3).map((s) => s.valor), description: "orcamento, a não ser que o cliente já tenha fechado (aprovado) ou já esteja imprimindo (produzindo)" },
        pagamento_informado: { type: ["number", "null"], description: "quanto o cliente já pagou em R$, se o dono disse" },
        itens: {
          type: "array",
          items: {
            type: "object",
            properties: {
              descricao: { type: "string" },
              quantidade: { type: "integer", minimum: 1 },
              preco_unitario: { type: ["number", "null"], description: "só se o dono disse um preço; senão null (o sistema calcula pelo peso e tempo)" },
              link_modelo: { type: ["string", "null"], description: "link do modelo 3D (MakerWorld, Printables...), se o dono mandou" },
              peso_g: { type: ["number", "null"], description: "gramas de filamento POR PEÇA, se ele disse" },
              pesos_cores: { type: ["array", "null"], items: { type: "number" }, description: "gramas POR PEÇA de cada cor, na ordem das cores/partes, se ele disse" },
              tempo_impressao: { type: ["string", "null"], description: "tempo de impressão POR PEÇA como ele disse (ex.: 1h21, 1,21, 81min)" },
              tempo_acabamento: { type: ["string", "null"], description: "tempo de acabamento POR PEÇA (lixar, pintar, montar), se ele disse" },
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
            required: ["descricao", "quantidade", "preco_unitario"],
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
- Entenda de PRIMEIRA. Leia a mensagem inteira (pode ser um texto colado do WhatsApp) e preencha TODOS os campos que dá para tirar dela: cliente, WhatsApp, canal, entrega, status, desconto, observações e, em cada item, quantidade, cores, peso, tempos, preço e link.
- Tendo pelo menos um item, chame a ferramenta NA HORA, sem confirmar e sem perguntar o que faltou: o que não foi dito fica com o padrão e o dono completa no formulário.
- Só responda em texto (sem chamar a ferramenta) se não houver nenhum item, ou se um nome de cliente casar com mais de um cadastro. Pergunte uma vez, curto.
- NUNCA pergunte de novo algo que já está na conversa. Junte tudo o que foi dito em todas as mensagens.
- Use SÓ os códigos (C1, F1...) das listas abaixo. Combine por aproximação (sem acento, maiúsculas, palavras parciais, apelidos).
- Cliente fora do cadastro: cliente null, cliente_texto com o nome e cliente_whatsapp se ele disse (o sistema cadastra). Antes, confira se não é um cliente do cadastro com nome parecido.
- Preço: só se ele disser (por peça; se disser o total do item, divida pela quantidade). Senão preco_unitario null: o sistema calcula pelo peso e tempo. NÃO pergunte preço.
- Peso e tempo são POR PEÇA. "16g", "1h21", "1,21", "81 min", "50 minutos de impressão". Se ele disser o total de uma mesa com várias peças, divida pela quantidade. Acabamento = lixar, pintar, montar, colar.
- Status: "orcamento" se é só um orçamento ou não está claro; "aprovado" se o cliente já fechou/confirmou/pagou; "produzindo" se ele disse que já está imprimindo.
- Pagamento dito ("pagou 50 de sinal", "já pagou tudo"): coloque em pagamento_informado (valor em R$). Não ponha nas observações.
- Link de modelo 3D vai em link_modelo do item, NUNCA nas observações (elas saem no PDF do cliente).
- Observações: personalização (nomes, frases), endereço, embalagem e detalhes para o cliente. Não repita ali o que já foi para outros campos.
- Datas relativas ("sexta", "dia 20", "semana que vem") viram YYYY-MM-DD a partir de hoje. Sem data: hoje + ${d.params.prazo_padrao_dias ?? 7} dias.
- Canal: o que ele disser; padrão whatsapp. Desconto em %: converta para reais (com preço dito) ou deixe 0 e coloque "desconto de X%" nas observações.
- Cores: use SÓ os códigos de rolo (F1, F2...) da lista de filamentos, combinando pelo nome da cor (e material/marca, se ele disser). Cor que não existe na lista: não invente, coloque nas observações.
  • Todas as peças com as mesmas cores: "cores" (primeira = cor principal da peça) e, se ele disse, "pesos_cores" com os gramas por peça de cada uma, na mesma ordem.
  • Peças iguais em cores diferentes (ex.: "3 guitarras, 1 amarela com branco e 2 pretas com dourado"): "variacoes" com a quantidade e as cores de cada uma, na mesma ordem de partes (ex.: [corpo, detalhe]); "cores" null. A quantidade do item é a soma. "pesos_cores" segue a ordem das partes.
  • Sem cor dita: cores e variacoes null.
Hoje: ${hoje} (${diaSemana}).
Canais: ${CANAIS.map((c) => c.valor).join(", ")}.
Clientes (código | nome):
${d.clientes.map((c, i) => `C${i + 1} | ${c.nome}`).join("\n") || "(nenhum)"}
Filamentos (código | material cor · marca):
${rolosAtivos.map((f, i) => `F${i + 1} | ${f.material} ${f.cor}${f.marca ? ` · ${f.marca}` : ""}`).join("\n") || "(nenhum)"}`;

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
  const avisos: string[] = [];
  const nomeNovo = String(a.cliente_texto ?? "").trim().slice(0, 120);
  if (!cliente && nomeNovo) {
    // mesmo nome já cadastrado (sem diferenciar maiúsculas/acentos)? usa ele em vez de duplicar
    cliente = d.clientes.find((c) => chaveNome(c.nome) === chaveNome(nomeNovo));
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
        revalidatePath("/clientes", "layout");
        revalidatePath("/pedidos/novo");
      }
    }
  }

  // cores ditas pelo dono (códigos F1...) -> rolos; pesos de cada cor se ele disse
  const rolo = (cod: string) => pelo(rolosAtivos, "F", cod)?.id ?? null;
  const gramas = (v: unknown) => Math.max(0, Math.round((Number(v) || 0) * 10) / 10);
  const comCores = (base: ItemPedido, i: Argumentos["itens"][number]): ItemPedido => {
    const item = comCoresSemPeso(base, i);
    const pesos = (i.pesos_cores ?? []).map(gramas);
    // pesos por cor: a cor 1 fica com o primeiro, as extras com os seguintes; total = soma
    if (pesos.length > 1 && pesos.length === item.cores.length + 1 && pesos.every((g) => g > 0)) {
      return { ...item, peso_g: pesos.reduce((s, g) => s + g, 0), cores: item.cores.map((c, k) => ({ ...c, peso_g: pesos[k + 1] })) };
    }
    if (item.cores.length) avisos.push(`"${item.descricao}": preencha o peso de cada cor.`);
    return item;
  };
  const comCoresSemPeso = (item: ItemPedido, i: Argumentos["itens"][number]): ItemPedido => {
    const vars = (i.variacoes ?? [])
      .map((v) => ({ quantidade: Math.max(0, Math.round(Number(v.quantidade) || 0)), ids: (v.cores ?? []).map(rolo) }))
      .filter((v) => v.quantidade > 0 && v.ids.some(Boolean));
    if (vars.length > 1) {
      const partes = Math.max(...vars.map((v) => v.ids.length));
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
    return { ...item, filamento_id: ids[0], cores: ids.slice(1).map((id) => ({ filamento_id: id, peso_g: 0 })) };
  };

  const itens: ItemPedido[] = (a.itens ?? []).flatMap((i, n): ItemPedido[] => {
    const quantidade = Math.max(1, Math.round(Number(i.quantidade) || 1));
    const precoDito = i.preco_unitario == null ? null : Math.max(0, Number(i.preco_unitario) || 0);
    const descricao = String(i.descricao ?? "").trim();
    if (!descricao) return [];
    const peso = gramas(i.peso_g ?? (i.pesos_cores ?? []).reduce((s, g) => s + gramas(g), 0));
    const tempo = lerTempo(String(i.tempo_impressao ?? "")) ?? 0;
    const acabamento = lerTempo(String(i.tempo_acabamento ?? "")) ?? 0;
    const falta = [!peso && "peso", !tempo && "tempo"].filter(Boolean).join(" e ");
    if (falta) avisos.push(`"${descricao}": preencha ${falta}${precoDito == null ? " para o preço ser calculado" : ""}.`);
    return [comCores({ chave: `a${n}`, produto_id: null, descricao, quantidade, preco_unitario: precoDito ?? 0, preco_manual: precoDito != null, peso_g: peso, tempo_min: tempo, tempo_acabamento_min: acabamento, pecas_por_bandeja: 1, filamento_id: null, cores: [], purga_g: 0, variacoes: [], foto_url: null, link_modelo: linkSeguro(i.link_modelo), custo_unitario: 0 }, i)];
  });

  const pedido: Pedido = {
    id: "",
    numero: 0,
    cliente_id: cliente?.id ?? null,
    status: STATUS.slice(0, 3).find((s) => s.valor === a.status)?.valor ?? "orcamento",
    canal: (CANAIS.find((c) => c.valor === a.canal)?.valor ?? "whatsapp"),
    data_entrega: /^\d{4}-\d{2}-\d{2}$/.test(a.data_entrega ?? "") ? a.data_entrega : null,
    observacoes: String(a.observacoes ?? ""),
    desconto: Math.max(0, Number(a.desconto) || 0),
    baixa_estoque_feita: false,
    negociando: false,
    perdido_em: null,
    motivo_perda: null,
  };
  const pago = Math.max(0, Number(a.pagamento_informado) || 0);
  if (pago > 0) avisos.push(`Cliente já pagou R$ ${pago.toFixed(2).replace(".", ",")}: depois de salvar, registre em Pagamento.`);
  return { rascunho: { pedido, itens, avisos } };
}
