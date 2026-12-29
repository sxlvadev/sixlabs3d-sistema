import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, MessageCircle, Pencil, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatarCnpj, formatarTelefone, iniciais, linkWhatsApp, reais } from "@/lib/format";
import { diaDe, haDias, hojeISO, infoCanal, infoStatus } from "../../pedidos/tipos";
import { EnviarEmail } from "../EnviarEmail";
import { COLUNAS_EMAIL, prefereEmail, type Email } from "../emails";
import { assuntoEmail, mensagem } from "../mensagens";
import { ItemLembrete } from "../lembretes/ItemLembrete";
import { lerLembretes } from "../lembretes/dados";
import { Historico } from "./Historico";
import { montarFicha, type Nota, type PedidoFicha } from "./ficha";

const botao = "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-md px-4 text-sm font-bold whitespace-nowrap";
const bloco = "rounded-xl bg-superficie p-4 md:px-[18px]";
const titulo = "text-[11px] font-bold tracking-wider text-cinza/75 uppercase";

async function Carregar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: c }, { data: pedidos, error }, { data: notas, error: erroNotas }, lembretes, { data: emails }] = await Promise.all([
    supabase.from("clientes").select("id, nome, whatsapp, email, tipo, cnpj, observacoes, created_at").eq("id", id).maybeSingle(),
    supabase
      .from("pedidos")
      .select(
        "id, numero, status, canal, data_entrega, desconto, created_at, entregue_em, contato_em, perdido_em, motivo_perda, aprovado_em, pedido_itens(descricao, quantidade, preco_unitario, custo_unitario, ordem), pagamentos(id, valor, forma, pago_em, created_at)",
      )
      .eq("cliente_id", id),
    supabase.from("notas_cliente").select("id, texto, created_at").eq("cliente_id", id),
    lerLembretes(),
    supabase.from("emails").select(COLUNAS_EMAIL).eq("cliente_id", id),
  ]);
  if (error || erroNotas) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">Erro ao carregar a ficha.</p>;
  if (!c) notFound();

  const hoje = hojeISO();
  const f = montarFicha((pedidos ?? []) as unknown as PedidoFicha[], (notas ?? []) as Nota[], hoje, (emails ?? []) as Email[]);
  const desde = diaDe(c.created_at);
  const mes = new Date(desde + "T12:00:00Z").toLocaleDateString("pt-BR", {
    timeZone: "UTC",
    month: "long",
    ...(desde.slice(0, 4) === hoje.slice(0, 4) ? {} : { year: "numeric" }),
  });
  const wa = linkWhatsApp(c.whatsapp);
  const porEmail = prefereEmail(c);
  const destaque = "bg-roxo text-white hover:bg-roxo-escuro";
  const comum = "bg-zinc-100 hover:brightness-95";
  const doCliente = (lembretes?.lista ?? []).filter((l) => l.clienteId === c.id);
  const numeros = (ns: number[]) => ns.map((n) => `#${n}`).join(", ");
  const dados = [
    { r: "WhatsApp", v: c.whatsapp ? formatarTelefone(c.whatsapp) : "não informado" },
    ...(c.email ? [{ r: "E-mail", v: <a href={`mailto:${c.email}`} className="break-all text-roxo">{c.email}</a> }] : []),
    ...(c.cnpj ? [{ r: "CNPJ", v: formatarCnpj(c.cnpj) }] : []),
    ...(f.origem ? [{ r: "Origem", v: infoCanal(f.origem).rotulo }] : []),
  ];

  return (
    <div className="space-y-3">
      <section className={`${bloco} flex flex-wrap items-center gap-4`}>
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-roxo-claro text-[19px] font-extrabold text-roxo" aria-hidden>
          {iniciais(c.nome)}
        </span>
        <div className="min-w-0 flex-[1_1_200px]">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-extrabold">{c.nome}</h1>
            {c.tipo === "PJ" && <span className="rounded bg-roxo-claro px-1.5 py-0.5 text-[10px] font-extrabold text-roxo">PJ</span>}
            {f.selo && <span className="rounded-full bg-roxo px-2.5 py-0.5 text-[11px] font-bold text-white">{f.selo}</span>}
          </div>
          <p className="mt-1 text-[13px] text-cinza/60">
            {[`Cliente desde ${mes}`, f.origem && `veio por ${infoCanal(f.origem).rotulo}`, f.ultimo != null && `último pedido ${haDias(f.ultimo)}`].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className={`${botao} ${porEmail ? comum : `order-first ${destaque}`}`}>
              <MessageCircle className="size-4" strokeWidth={2} aria-hidden /> WhatsApp
            </a>
          )}
          {c.email && (
            <EnviarEmail
              clienteId={c.id}
              para={c.email}
              assunto={assuntoEmail()}
              texto={mensagem("livre", { cliente: c.nome })}
              className={`${botao} ${porEmail ? `order-first ${destaque}` : comum}`}
            />
          )}
          <Link href={`/pedidos/novo?cliente=${c.id}`} className={`${botao} bg-zinc-100 hover:brightness-95`}>
            <Plus className="size-4" strokeWidth={2.5} aria-hidden /> Pedido
          </Link>
          <Link href={`/clientes/${c.id}/editar`} aria-label="Editar cliente" className="grid size-11 shrink-0 place-items-center rounded-md bg-zinc-100 hover:brightness-95">
            <Pencil className="size-4" strokeWidth={2} aria-hidden />
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Numero titulo="Total comprado" valor={reais(f.total)} detalhe={f.fechados === 1 ? "1 pedido" : `${f.fechados} pedidos`} />
        <Numero titulo="Ticket médio" valor={reais(f.ticket)} detalhe="por pedido fechado" />
        <Numero titulo="A receber" valor={reais(f.falta)} detalhe={f.devendo.length ? `do pedido ${numeros(f.devendo)}` : "nada em aberto"} destaque={f.falta > 0} />
        <Numero titulo="Em negociação" valor={reais(f.negociacao)} detalhe={f.orcamentos.length ? `orçamento ${numeros(f.orcamentos)}` : "nenhum orçamento"} />
      </section>

      {/* no celular o que está aberto vem antes do histórico */}
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          <section className={bloco}>
            <div className="flex items-center justify-between gap-2">
              <h2 className={titulo}>Lembretes</h2>
              <Link href={`/clientes/lembretes/novo?cliente=${c.id}`} className="-my-2 py-2 text-xs font-bold text-roxo">
                + Lembrete
              </Link>
            </div>
            {!doCliente.length && <p className="pt-2 text-[13px] text-cinza/60">Nenhum lembrete.</p>}
            <ul>
              {doCliente.map((l) => (
                <ItemLembrete key={l.chave} l={l} naFicha />
              ))}
            </ul>
          </section>
          <section className={bloco}>
            <h2 className={`${titulo} mb-1.5`}>Em aberto</h2>
            {!f.abertos.length && <p className="py-2 text-[13px] text-cinza/60">Nenhum pedido em aberto.</p>}
            {f.abertos.map((p) => {
              const st = infoStatus(p.status);
              return (
                <Link key={p.id} href={`/pedidos/${p.id}`} className="flex items-center gap-2.5 py-2 hover:brightness-[1.08]">
                  <span className="w-[30px] shrink-0 text-xs font-bold text-cinza/60">#{p.numero}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold">{p.resumo}</span>
                    <span className="block text-xs text-cinza/60">{p.detalhe}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cor}`}>{st.rotulo}</span>
                </Link>
              );
            })}
          </section>
          <section className={`${bloco} space-y-2.5`}>
            <h2 className={titulo}>Dados</h2>
            <dl className="space-y-2.5 text-[13px]">
              {dados.map((d) => (
                <div key={d.r} className="flex justify-between gap-3">
                  <dt className="text-cinza/60">{d.r}</dt>
                  <dd className="text-right font-semibold">{d.v}</dd>
                </div>
              ))}
            </dl>
            {c.observacoes && <p className="rounded-lg bg-zinc-50 p-3 text-[13px] leading-normal whitespace-pre-line text-cinza/75">{c.observacoes}</p>}
          </section>
        </div>
        <Historico cliente={c.id} eventos={f.eventos} />
      </div>
    </div>
  );
}

function Numero({ titulo, valor, detalhe, destaque }: { titulo: string; valor: string; detalhe: string; destaque?: boolean }) {
  return (
    <div className={`min-w-0 rounded-lg px-4 py-3.5 ${destaque ? "bg-roxo text-white" : "bg-superficie"}`}>
      <p className="text-[11px] font-bold tracking-wider uppercase opacity-80">{titulo}</p>
      <p className="mt-1 text-xl font-extrabold tracking-tight md:text-[22px]">{valor}</p>
      <p className="text-xs opacity-75">{detalhe}</p>
    </div>
  );
}

export default function FichaClientePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-[1120px]">
      <Link href="/clientes/lista" className="mb-2 inline-flex min-h-8 items-center gap-1 text-[13px] font-semibold text-cinza/60 hover:text-cinza">
        <ChevronLeft className="size-3.5" strokeWidth={2.5} aria-hidden /> Clientes
      </Link>
      <Suspense fallback={<p className="carregando text-sm text-cinza/60">Carregando...</p>}>
        <Carregar params={params} />
      </Suspense>
    </div>
  );
}
