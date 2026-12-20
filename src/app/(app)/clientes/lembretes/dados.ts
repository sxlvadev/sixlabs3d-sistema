import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { hojeISO } from "../../pedidos/tipos";
import { REGRAS, montarLembretes, type LinhaLembrete, type PedidoLembrete, type Regra } from "./lembretes";

/** Lembretes pendentes e as regras ligadas; null se não deu para ler. Uma leitura só por página (menu, aba e tela). */
export const lerLembretes = cache(async () => {
  const supabase = await createClient();
  const [clientes, pedidos, linhas, config] = await Promise.all([
    supabase.from("clientes").select("id, nome, whatsapp, email, tipo"),
    supabase
      .from("pedidos")
      .select(
        "id, numero, cliente_id, status, desconto, created_at, contato_em, perdido_em, entregue_em, pedido_itens(descricao, quantidade, preco_unitario, custo_unitario, ordem), pagamentos(valor)",
      ),
    // dos feitos, só interessam os automáticos (para não voltarem)
    supabase.from("lembretes").select("id, chave, cliente_id, titulo, data, feito_em").or("feito_em.is.null,chave.not.is.null"),
    supabase.from("configuracoes").select("lembrete_orcamento, lembrete_pronto, lembrete_posvenda, lembrete_sumido").eq("id", true).single(),
  ]);
  if (clientes.error || pedidos.error || linhas.error || config.error) return null;
  const regras = Object.fromEntries(REGRAS.map((r) => [r.chave, config.data[r.chave] === true])) as Record<Regra, boolean>;
  return {
    regras,
    lista: montarLembretes(
      { clientes: clientes.data, pedidos: pedidos.data as unknown as PedidoLembrete[], linhas: linhas.data as LinhaLembrete[], regras },
      hojeISO(),
    ),
  };
});
