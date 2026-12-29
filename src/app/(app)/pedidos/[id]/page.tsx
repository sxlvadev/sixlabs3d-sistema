import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { linkWhatsApp } from "@/lib/format";
import { resumoItens } from "../../clientes/funil";
import { EnviarEmail } from "../../clientes/EnviarEmail";
import { COLUNAS_EMAIL, diaHora, prefereEmail, situacaoEmail, type Email } from "../../clientes/emails";
import { assuntoEmail, mensagem } from "../../clientes/mensagens";
import { AcoesOrcamento } from "../AcoesOrcamento";
import { FormPedido } from "../FormPedido";
import { excluirPedido } from "../actions";
import { dadosFormPedido } from "../dados";
import { MOTIVOS, diaDe, diasEntre, diasParado, estaAtrasado, haDias, hojeISO, totaisPedido, type ItemPedido, type Pedido } from "../tipos";
import { aReceber, type Pagamento } from "../pagamentos";
import { BotaoExcluir } from "./BotaoExcluir";
import { Pagamentos } from "./Pagamentos";

async function Carregar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: p }, { data: itens }, { data: pagos }, d, { data: emails }] = await Promise.all([
    supabase.from("pedidos").select("*, clientes(nome, whatsapp, email, tipo)").eq("id", id).maybeSingle(),
    supabase.from("pedido_itens").select("*").eq("pedido_id", id).order("ordem"),
    supabase.from("pagamentos").select("id, valor, forma, pago_em").eq("pedido_id", id).order("pago_em").order("created_at"),
    dadosFormPedido(),
    supabase.from("emails").select(COLUNAS_EMAIL).eq("pedido_id", id).order("enviado_em", { ascending: false }),
  ]);
  if (!p) notFound();

  const pedido: Pedido = { ...p, desconto: Number(p.desconto) };
  const itensIniciais: ItemPedido[] = (itens ?? []).map((i) => ({
    chave: i.id,
    produto_id: i.produto_id,
    descricao: i.descricao,
    quantidade: i.quantidade,
    preco_unitario: Number(i.preco_unitario),
    // itens de antes da migração 0013 têm preço digitado: tratados como manuais
    preco_manual: i.preco_manual ?? true,
    peso_g: Number(i.peso_g),
    tempo_min: i.tempo_min,
    tempo_acabamento_min: i.tempo_acabamento_min,
    pecas_por_bandeja: i.pecas_por_bandeja ?? 1,
    filamento_id: i.filamento_id,
    cores: Array.isArray(i.cores) ? i.cores : [],
    purga_g: Number(i.purga_g) || 0,
    variacoes: Array.isArray(i.variacoes) ? i.variacoes : [],
    foto_url: i.foto_url ?? null,
    link_modelo: i.link_modelo ?? null,
    custo_unitario: Number(i.custo_unitario),
  }));

  const total = totaisPedido(itensIniciais, pedido.desconto).total;
  const cliente = p.clientes as { nome: string; whatsapp: string | null; email: string | null; tipo: string } | null;
  const texto = mensagem("retomar", { cliente: cliente?.nome ?? null, itens: resumoItens(itensIniciais), valor: total });
  const textoEmail = mensagem(p.status === "orcamento" ? (p.contato_em ? "retomar" : "enviar") : p.status === "pronto" ? "pronto" : "livre", {
    cliente: cliente?.nome ?? null,
    numero: p.numero,
    itens: resumoItens(itensIniciais),
    valor: total,
    falta: aReceber({ status: p.status, total }, (pagos ?? []).reduce((s, x) => s + Number(x.valor), 0)),
  });
  const email = {
    clienteId: p.cliente_id,
    pedidoId: p.id,
    para: cliente?.email ?? null,
    assunto: assuntoEmail(p),
    texto: textoEmail,
    anexar: p.status === "orcamento",
  };
  // empresa com orçamento em aberto: o botão fica junto das ações, não no topo
  const emailNasAcoes = prefereEmail(cliente) && p.status === "orcamento" && !p.perdido_em;
  const criado = new Date(p.created_at);
  const hoje = hojeISO();
  const criadoTexto = `Criado em ${criado.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" })} às ${criado.toLocaleTimeString("pt-BR", { timeZone: "America/Fortaleza", hour: "2-digit", minute: "2-digit" })}`;
  const duracao = p.entregue_em
    ? ` · entregue ${diasEntre(diaDe(p.created_at), diaDe(p.entregue_em))} dia(s) depois`
    : ` (${haDias(diasEntre(diaDe(p.created_at), hoje))})`;

  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-[13px] text-cinza/60">
            <Link href="/pedidos" className="font-semibold text-roxo">
              Pedidos
            </Link>{" "}
            / #{p.numero}
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h1 className="text-[26px] leading-tight font-extrabold tracking-tight md:text-3xl">Pedido #{p.numero}</h1>
            {estaAtrasado(p, hoje) && <span className="rounded-full bg-roxo px-2 py-0.5 text-[11px] font-bold text-white">ATRASADO</span>}
          </div>
          <p className="mt-1 text-[13px] text-cinza/60">
            {criadoTexto}
            {duracao}
          </p>
        </div>
        {!emailNasAcoes && (
          <EnviarEmail {...email} className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md bg-zinc-100 px-4 text-sm font-bold hover:brightness-95" />
        )}
        <a
          href={`/pedidos/${p.id}/orcamento`}
          target="_blank"
          aria-label="Orçamento em PDF"
          className={`inline-flex min-h-11 shrink-0 items-center rounded-md bg-roxo-claro px-4 text-sm font-bold whitespace-nowrap text-roxo hover:brightness-95 ${emailNasAcoes ? "ml-auto" : ""}`}
        >
          <span className="max-sm:hidden">Orçamento&nbsp;</span>PDF
        </a>
      </div>
      {pedido.status === "orcamento" && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-superficie p-4 md:p-5">
          <div>
            <h2 className="text-xs font-bold tracking-wider text-cinza/75 uppercase">Orçamento</h2>
            <p className="text-lg font-bold">{pedido.perdido_em ? "Perdido" : pedido.negociando ? "Negociando" : "Enviado"}</p>
            <p className="text-xs text-cinza/60">
              {pedido.perdido_em
                ? `Motivo: ${MOTIVOS.find((m) => m.valor === pedido.motivo_perda)?.rotulo.toLowerCase() ?? "outro"}`
                : `${p.contato_em ? "Último contato" : "Criado"} ${haDias(diasParado(p, hoje))}`}
            </p>
          </div>
          <div className="w-full sm:w-64">
            <AcoesOrcamento
              id={p.id}
              negociando={pedido.negociando}
              email={emailNasAcoes ? email : undefined}
              porEmail={emailNasAcoes}
              perdido={pedido.perdido_em ? (pedido.motivo_perda ?? "outro") : null}
              whatsapp={linkWhatsApp(cliente?.whatsapp, texto) ?? `https://wa.me/?text=${encodeURIComponent(texto)}`}
            />
          </div>
        </section>
      )}
      {!!emails?.length && (
        <section className="rounded-xl bg-superficie p-4 md:p-5">
          <h2 className="mb-1 text-xs font-bold tracking-wider text-cinza/75 uppercase">E-mails enviados</h2>
          <ul>
            {(emails as Email[]).map((e) => (
              <li key={e.id} className="py-1.5 text-sm">
                <b className="wrap-break-word">{e.para}</b>
                <span className="block text-xs text-cinza/75">
                  Enviado {diaHora(e.enviado_em)} · <span className={e.aberto_em ? "font-bold text-roxo" : ""}>{situacaoEmail(e)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {/* pagos é null enquanto a migração 0012 não rodou */}
      {pagos && (
        <Pagamentos
          pedido={p.id}
          total={total}
          pagamentos={pagos.map((x) => ({ ...x, valor: Number(x.valor) })) as Pagamento[]}
          hoje={hoje}
        />
      )}
      <FormPedido pedido={pedido} itensIniciais={itensIniciais} {...d} entregaPadrao="" />
      <BotaoExcluir id={p.id} numero={p.numero} acao={excluirPedido} />
    </div>
  );
}

export default function EditarPedidoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-[820px]">
      <Suspense fallback={<p className="carregando text-sm text-cinza/60">Carregando...</p>}>
        <Carregar params={params} />
      </Suspense>
    </div>
  );
}
