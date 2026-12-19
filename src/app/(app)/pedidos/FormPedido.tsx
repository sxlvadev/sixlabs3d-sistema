"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { calcularCusto, formatarTempo, precoKgItem, precoSugerido, type ParamsCusto } from "@/lib/custos";
import type { FilamentoResumo } from "@/lib/dados";
import { reais } from "@/lib/format";
import { TriangleAlert } from "lucide-react";
import { CampoTempo } from "@/components/CampoTempo";
import { salvarPedido } from "./actions";
import { Modelo } from "./Modelo";
import { CampoCliente } from "./CampoCliente";
import { CANAIS, STATUS, bandejas, descreverCores, gramasItem, gramasPorRolo, minutosImpressao, porBandeja, totaisPedido, type CorExtra, type ItemPedido, type Pedido, type Variacao } from "./tipos";

// 16px no celular: com menos que isso o iPhone dá zoom na página ao tocar no campo
const campo = "w-full min-h-11 rounded-lg bg-zinc-100 px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-roxo/40 md:text-[15px]";
const pequeno = "w-full min-h-10 rounded-lg bg-zinc-100 px-2.5 py-2 text-base outline-none focus:ring-2 focus:ring-roxo/40 md:text-sm";
const rotulo = "mb-1.5 block text-[11px] font-bold tracking-wider text-cinza/75 uppercase";
const secao = "rounded-xl bg-superficie p-4 md:p-5";
const tituloSecao = "flex items-baseline justify-between gap-2 text-xs font-bold tracking-wider text-cinza/75 uppercase";

/** campo pequeno sem largura total (para gramas/quantidade ao lado do rolo) */
const curto = pequeno.replace("w-full ", "");

const novaChave = () => Math.random().toString(36).slice(2);
const n = (s: string) => {
  const v = Number(s.replace(",", "."));
  return Number.isFinite(v) ? v : 0;
};

export function FormPedido({
  pedido,
  itensIniciais,
  clientes,
  filamentos,
  params,
  entregaPadrao,
  clienteInicial,
}: {
  pedido?: Pedido;
  itensIniciais?: ItemPedido[];
  clientes: { id: string; nome: string }[];
  filamentos: FilamentoResumo[];
  params: ParamsCusto;
  entregaPadrao: string;
  /** cliente já escolhido ao abrir "novo pedido" pela ficha */
  clienteInicial?: string;
}) {
  const [estado, acao, salvando] = useActionState(salvarPedido, {});
  const [desconto, setDesconto] = useState(String(pedido?.desconto || ""));
  const [abrirAvulso, setAbrirAvulso] = useState(false);
  const rolos = filamentos.filter((f) => f.ativo);

  const custoDe = (i: Pick<ItemPedido, "peso_g" | "tempo_min" | "tempo_acabamento_min" | "filamento_id"> & { cores?: CorExtra[]; purga_g?: number; pecas_por_bandeja?: number }, material = "PLA") => {
    const precoKg = precoKgItem(material, i.filamento_id, i.cores ?? [], i.peso_g, filamentos, i.purga_g ?? 0);
    // peso e tempo são da bandeja: o custo de uma peça é a fração dela (o acabamento já é por peça)
    const pb = porBandeja(i);
    return calcularCusto({ peso_g: i.peso_g / pb, tempo_min: i.tempo_min / pb, tempo_acabamento_min: i.tempo_acabamento_min, preco_kg: precoKg }, params);
  };
  /** custo por peça; com peças em cores diferentes, a média pelas quantidades */
  const custoItem = (i: ItemPedido) => {
    const mat = (id: string | null) => filamentos.find((f) => f.id === id)?.material;
    const vs = i.variacoes.filter((v) => v.quantidade > 0);
    const q = vs.reduce((s, v) => s + v.quantidade, 0);
    if (!q) return custoDe(i, mat(i.filamento_id)).total;
    const soma = vs.reduce((s, v) => {
      const comCores = { ...i, filamento_id: v.filamento_id, cores: i.cores.map((c, k) => ({ ...c, filamento_id: v.extras?.[k] ?? c.filamento_id })) };
      return s + custoDe(comCores, mat(v.filamento_id)).total * v.quantidade;
    }, 0);
    return Math.round((soma / q) * 100) / 100;
  };

  // itens ainda não salvos (do assistente) chegam sem custo: calcula aqui, e o preço automático junto
  const [itens, setItens] = useState<ItemPedido[]>(() =>
    (itensIniciais ?? []).map((i) => {
      const item = { ...i, cores: i.cores ?? [], purga_g: i.purga_g ?? 0, variacoes: i.variacoes ?? [] };
      if (pedido?.id) return item;
      const custo_unitario = custoItem(item);
      return { ...item, custo_unitario, preco_unitario: item.preco_manual ? item.preco_unitario : precoSugerido(custo_unitario, params.margem_lucro_padrao_pct) };
    }),
  );

  const sugerido = (custo: number) => precoSugerido(custo, params.margem_lucro_padrao_pct);

  function atualizar(chave: string, mudanca: Partial<ItemPedido>) {
    setItens((xs) =>
      xs.map((i) => {
        if (i.chave !== chave) return i;
        const novo = { ...i, ...mudanca };
        // peças em cores diferentes: a quantidade é a soma, e a "principal" é a primeira cor
        if (novo.variacoes.length) {
          novo.quantidade = Math.max(1, novo.variacoes.reduce((s, v) => s + v.quantidade, 0));
          novo.filamento_id = novo.variacoes[0].filamento_id;
        }
        // recalcula custo se mudou algo que afeta o custo
        if (["filamento_id", "cores", "purga_g", "variacoes", "peso_g", "tempo_min", "tempo_acabamento_min", "pecas_por_bandeja"].some((k) => k in mudanca)) {
          novo.custo_unitario = custoItem(novo);
        }
        // preço automático acompanha o custo até o dono digitar um preço
        if (!novo.preco_manual) novo.preco_unitario = sugerido(novo.custo_unitario);
        return novo;
      }),
    );
  }

  const t = totaisPedido(itens, n(desconto));
  // no celular, ao editar, os itens salvos começam recolhidos (cores e tempo) para a tela não ficar enorme
  const [recolhidos, setRecolhidos] = useState<string[]>(() => (pedido ? (itensIniciais ?? []).map((i) => i.chave) : []));
  const alternar = (chave: string) => setRecolhidos((xs) => (xs.includes(chave) ? xs.filter((x) => x !== chave) : [...xs, chave]));
  const corDoRolo = (id: string) => filamentos.find((f) => f.id === id)?.cor;

  // filamento que o pedido vai gastar x o que tem no rolo (só antes da baixa: depois já saiu do estoque)
  const faltas = pedido?.baixa_estoque_feita
    ? []
    : [...gramasPorRolo(itens)].flatMap(([id, g]) => {
        const rolo = filamentos.find((f) => f.id === id);
        return rolo && g > rolo.gramas_restantes ? [{ rolo, precisa: g, falta: g - rolo.gramas_restantes }] : [];
      });

  return (
    <form action={acao} className="space-y-4">
      {pedido && <input type="hidden" name="id" value={pedido.id} />}
      <input type="hidden" name="itens" value={JSON.stringify(itens)} />

      <section className={`${secao} space-y-4`}>
        <h2 className={tituloSecao}>Cliente e entrega</h2>
        <div>
          <span className={rotulo}>
            Cliente <span className="font-medium tracking-normal text-cinza/60 normal-case">(opcional)</span>
          </span>
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <CampoCliente clientes={clientes} inicial={pedido?.cliente_id ?? clienteInicial ?? null} className={campo} />
            </div>
            <Link href="/clientes/novo" className="mt-1 flex min-h-11 items-center rounded-lg bg-roxo-claro px-3.5 text-sm font-bold whitespace-nowrap text-roxo">
              + Novo
            </Link>
          </div>
        </div>

        <fieldset>
          <legend className={rotulo}>Canal de origem</legend>
          <div className="grid grid-cols-4 gap-1 rounded-[10px] bg-zinc-100 p-1">
            {CANAIS.map((c) => (
              <label key={c.valor} className="cursor-pointer">
                <input type="radio" name="canal" value={c.valor} defaultChecked={(pedido?.canal ?? "whatsapp") === c.valor} className="peer sr-only" />
                <span className="block rounded-[7px] py-2.5 text-center text-[13px] font-semibold text-cinza/75 peer-checked:bg-superficie peer-checked:text-roxo peer-focus-visible:ring-2 peer-focus-visible:ring-roxo/40 sm:text-sm">
                  {c.rotulo}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className={rotulo}>Entrega</span>
            <input name="data_entrega" type="date" defaultValue={pedido ? (pedido.data_entrega ?? "") : entregaPadrao} className={`${campo} min-h-12 min-w-0 appearance-none`} />
          </label>
          <label className="block min-w-0">
            <span className={rotulo}>Status</span>
            <select name="status" defaultValue={pedido?.status ?? "orcamento"} className={`${campo} min-h-12`}>
              {STATUS.map((s) => (
                <option key={s.valor} value={s.valor}>
                  {s.rotulo}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className={`${secao} space-y-3`}>
        <h2 className={tituloSecao}>
          Itens
          {itens.length > 0 && (
            <span className="font-semibold tracking-normal text-cinza/60 normal-case">
              {itens.length} {itens.length === 1 ? "item" : "itens"} · {itens.reduce((s, i) => s + i.quantidade, 0)} peças
            </span>
          )}
        </h2>

        {itens.length === 0 && <p className="text-sm text-cinza/60">Nenhum item ainda.</p>}

        <ul className="space-y-2">
          {itens.map((i) => (
            <li key={i.chave} className="rounded-[10px] bg-zinc-50 p-3 md:p-4">
              <div className="flex items-start gap-2">
                {/* o texto invisível dá a altura: descrição longa quebra linha em vez de ser cortada */}
                <span className="grid min-w-0 flex-1 py-1.5 text-[17px] font-bold">
                  <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre-wrap wrap-anywhere">{i.descricao + " "}</span>
                  <textarea
                    rows={1}
                    value={i.descricao}
                    onChange={(e) => atualizar(i.chave, { descricao: e.target.value.replace(/\n/g, " ") })}
                    onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                    className="col-start-1 row-start-1 resize-none overflow-hidden rounded border-0 bg-transparent p-0 wrap-anywhere outline-none focus:ring-0"
                    aria-label="Descrição"
                  />
                </span>
                <button type="button" onClick={() => setItens((xs) => xs.filter((x) => x.chave !== i.chave))} className="-mr-2 grid size-10 shrink-0 place-items-center rounded-lg text-sm text-cinza/60 hover:text-red-600" aria-label="Remover item">
                  ✕
                </button>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                {i.variacoes.length ? (
                  <span className="px-1 text-sm font-semibold tabular-nums">{i.quantidade} peças</span>
                ) : (
                <div className="flex items-center rounded-lg bg-zinc-100">
                  <button type="button" onClick={() => atualizar(i.chave, { quantidade: Math.max(1, i.quantidade - 1) })} className="h-11 w-10 text-xl">
                    −
                  </button>
                  <input
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={i.quantidade}
                    onChange={(e) => atualizar(i.chave, { quantidade: Math.max(1, Math.round(n(e.target.value))) })}
                    className="w-12 bg-transparent text-center text-base font-bold outline-none"
                    aria-label="Quantidade"
                  />
                  <button type="button" onClick={() => atualizar(i.chave, { quantidade: i.quantidade + 1 })} className="h-11 w-10 text-xl">
                    +
                  </button>
                </div>
                )}
                <label className="flex items-center gap-2 text-[13px] text-cinza/60">
                  R$/un
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    value={i.preco_unitario}
                    onChange={(e) => atualizar(i.chave, { preco_unitario: n(e.target.value), preco_manual: true })}
                    className={`${curto} w-28 text-right font-bold ${i.preco_manual ? "" : "text-roxo"}`}
                  />
                </label>
              </div>
              <p className="mt-1 flex flex-wrap items-center justify-end gap-x-2 text-right text-xs text-cinza/60">
                {i.preco_manual ? (
                  <>
                    <span>
                      Preço manual · automático seria <b>{reais(sugerido(i.custo_unitario))}</b>
                    </span>
                    <button type="button" onClick={() => atualizar(i.chave, { preco_manual: false })} className="min-h-9 font-semibold text-roxo">
                      Usar automático
                    </button>
                  </>
                ) : i.custo_unitario > 0 ? (
                  <span className="py-0.5">Automático: custo + {params.margem_lucro_padrao_pct}% · digite para mudar</span>
                ) : (
                  <span className="py-0.5 font-semibold text-amber-800">Preencha peso e tempo para calcular o preço</span>
                )}
              </p>

              <Modelo item={i} onMudar={(m) => atualizar(i.chave, m)} />

              <button
                type="button"
                onClick={() => alternar(i.chave)}
                aria-expanded={!recolhidos.includes(i.chave)}
                className="mt-3 flex min-h-10 w-full items-center gap-2 rounded-lg bg-superficie px-3 py-1.5 text-left text-sm md:hidden"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">Cores e tempo</span>
                  {recolhidos.includes(i.chave) && (
                    <span className="block text-xs wrap-anywhere text-cinza/60">{descreverCores(i, corDoRolo) || "Sem filamento"}</span>
                  )}
                </span>
                <span className="shrink-0 font-semibold text-roxo">{recolhidos.includes(i.chave) ? "Editar" : "Recolher"}</span>
              </button>

              <div className={`mt-3 space-y-2 rounded-lg bg-superficie p-3 ${recolhidos.includes(i.chave) ? "max-md:hidden" : ""}`}>
              <p className="text-[10px] font-bold tracking-wider text-cinza/60 uppercase max-md:hidden">Cores e tempo</p>
              <Cores item={i} rolos={rolos} onMudar={(m) => atualizar(i.chave, m)} />

              <div className="grid grid-cols-3 gap-2 pt-1">
                <label className="text-xs text-cinza/60">
                  Peças/bandeja
                  <input
                    type="number"
                    min="1"
                    step="1"
                    inputMode="numeric"
                    value={i.pecas_por_bandeja}
                    onChange={(e) => atualizar(i.chave, { pecas_por_bandeja: Math.max(1, Math.round(Number(e.target.value) || 1)) })}
                    aria-describedby={`bandeja-${i.chave}`}
                    className={pequeno}
                  />
                </label>
                <label className="text-xs text-cinza/60">
                  {i.pecas_por_bandeja > 1 ? "Impressão/bandeja" : "Impressão"}
                  <CampoTempo rotulo="Tempo de impressão" minutos={i.tempo_min} onMinutos={(m) => atualizar(i.chave, { tempo_min: m })} className={pequeno} />
                </label>
                <label className="text-xs text-cinza/60">
                  Acabamento
                  <CampoTempo rotulo="Tempo de acabamento" placeholder="ex.: 15min" minutos={i.tempo_acabamento_min} onMinutos={(m) => atualizar(i.chave, { tempo_acabamento_min: m })} className={pequeno} />
                </label>
              </div>
              </div>

              <p className="mt-3 flex items-baseline justify-between gap-3 text-xs text-cinza/60">
                <span id={`bandeja-${i.chave}`}>
                  {i.pecas_por_bandeja > 1 && <b className="text-cinza/80">{bandejas(i)} {bandejas(i) === 1 ? "bandeja" : "bandejas"} · </b>}
                  {Math.round(gramasItem(i))} g · {formatarTempo(minutosImpressao(i))} · custo {reais(i.custo_unitario)}/un
                </span>
                <b className="shrink-0 text-lg text-cinza">{reais(i.quantidade * i.preco_unitario)}</b>
              </p>
            </li>
          ))}
        </ul>

        {!abrirAvulso && (
          <button type="button" onClick={() => setAbrirAvulso(true)} className="min-h-11 w-full rounded-[10px] border border-dashed border-roxo/50 px-4 py-2.5 text-sm font-bold text-roxo hover:bg-roxo-claro">
            + Adicionar item
          </button>
        )}

        {abrirAvulso && (
          <ItemAvulso
            rolos={rolos}
            custoDe={custoDe}
            onAdicionar={(item) => {
              setItens((xs) => [...xs, { ...item, cores: [], purga_g: 0, variacoes: [], foto_url: null, link_modelo: null, chave: novaChave() }]);
              setAbrirAvulso(false);
            }}
            onCancelar={() => setAbrirAvulso(false)}
          />
        )}
      </section>

      <section className={secao}>
        <h2 className={`${tituloSecao} mb-3`}>Valores</h2>
        <div className="flex justify-between py-1 text-[15px]">
          <span className="text-cinza/75">Subtotal</span>
          <span>{reais(t.subtotal)}</span>
        </div>
        <label className="flex items-center justify-between py-1 text-[15px]">
          <span className="text-cinza/75">Desconto (R$)</span>
          <input name="desconto" type="number" step="0.01" min="0" inputMode="decimal" value={desconto} onChange={(e) => setDesconto(e.target.value)} placeholder="0,00" className={`${curto} w-28 text-right`} />
        </label>
        <div className="mt-2.5 flex items-baseline justify-between">
          <span className="text-[17px] font-extrabold">Total</span>
          <span className="text-[26px] font-extrabold text-roxo md:text-[30px]">{reais(t.total)}</span>
        </div>
        <div className="mt-3 rounded-[10px] bg-roxo-claro px-3.5 py-3 text-sm text-roxo">
          <div className="flex justify-between gap-2">
            <span>Custo {reais(t.custo)}</span>
            <b>
              Lucro {reais(t.lucro)}
              {t.total > 0 && ` (${Math.round((t.lucro / t.total) * 100)}%)`}
            </b>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-superficie">
            <div className="h-full bg-roxo" style={{ width: `${t.total > 0 ? Math.max(0, Math.min(100, (t.lucro / t.total) * 100)) : 0}%` }} />
          </div>
        </div>
      </section>

      <section className={secao}>
        <label className="block">
          <span className={rotulo}>Observações</span>
          <textarea name="observacoes" rows={3} defaultValue={pedido?.observacoes ?? ""} placeholder="Cores, personalização, endereço..." className={campo} />
        </label>
      </section>

      {faltas.length > 0 && (
        <div role="status" className="rounded-[10px] bg-roxo-claro px-4 py-3.5 text-sm text-roxo">
          <p className="flex items-center gap-2 font-bold">
            <TriangleAlert className="size-4.5 shrink-0" strokeWidth={2} aria-hidden />
            Filamento insuficiente
          </p>
          <ul className="mt-1 space-y-0.5 text-cinza">
            {faltas.map(({ rolo, precisa, falta }) => (
              <li key={rolo.id}>
                {rolo.material} {rolo.cor}
                {rolo.marca ? ` · ${rolo.marca}` : ""}: precisa {Math.ceil(precisa)} g, tem {Math.floor(rolo.gramas_restantes)} g, <b>faltam {Math.ceil(falta)} g</b>
              </li>
            ))}
          </ul>
        </div>
      )}

      {estado.erro && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{estado.erro}</p>}

      {/* data-barra-salvar: no celular o botão do assistente sobe (novo) ou some (editar) para não cobrir esta barra */}
      <div
        data-barra-salvar={pedido ? "editar" : "novo"}
        className="sticky bottom-[calc(3.4rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex gap-2 bg-superficie px-4 py-2.5 shadow-[0_-4px_16px_rgb(0_0_0/0.08)] md:bottom-20 md:mx-0 md:rounded-xl md:p-2.5 md:shadow-[0_8px_24px_rgb(0_0_0/0.18)]"
      >
        <button disabled={salvando} className="min-h-12 flex-1 rounded-lg bg-roxo text-[15px] font-bold text-white hover:bg-roxo-escuro disabled:opacity-60">
          {salvando ? "Salvando..." : "Salvar pedido"}
        </button>
        <Link href="/pedidos" className="inline-flex min-h-12 items-center rounded-lg bg-zinc-100 px-5.5 text-[15px] font-semibold">
          Cancelar
        </Link>
      </div>
    </form>
  );
}

function ItemAvulso({
  rolos,
  custoDe,
  onAdicionar,
  onCancelar,
}: {
  rolos: FilamentoResumo[];
  custoDe: (i: Pick<ItemPedido, "peso_g" | "tempo_min" | "tempo_acabamento_min" | "filamento_id" | "pecas_por_bandeja">, material?: string) => ReturnType<typeof calcularCusto>;
  onAdicionar: (i: Omit<ItemPedido, "chave" | "cores" | "purga_g" | "variacoes" | "foto_url" | "link_modelo">) => void;
  onCancelar: () => void;
}) {
  const [descricao, setDescricao] = useState("");
  const [peso, setPeso] = useState("");
  const [tempo, setTempo] = useState(0);
  const [acab, setAcab] = useState(0);
  const [filamentoId, setFilamentoId] = useState(rolos[0]?.id ?? "");
  const [preco, setPreco] = useState("");

  const base = { peso_g: n(peso), tempo_min: tempo, tempo_acabamento_min: acab, pecas_por_bandeja: 1, filamento_id: filamentoId || null };
  const c = custoDe(base, rolos.find((f) => f.id === filamentoId)?.material);

  return (
    <div className="space-y-2.5 rounded-[10px] bg-roxo-claro p-4 [&_input]:bg-superficie [&_select]:bg-superficie">
      <p className="text-sm font-extrabold text-roxo">Novo item</p>
      <input value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Descrição *" className={pequeno} />
      <div className="grid grid-cols-3 items-start gap-2 text-xs text-cinza/75">
        <label>
          Peso (g)
          <input type="number" min="0" step="any" inputMode="decimal" value={peso} onChange={(e) => setPeso(e.target.value)} placeholder="16" className={pequeno} />
        </label>
        <label>
          Impressão
          <CampoTempo rotulo="Tempo de impressão" placeholder="1,21" minutos={tempo} onMinutos={setTempo} className={pequeno} />
        </label>
        <label>
          Acabamento
          <CampoTempo rotulo="Tempo de acabamento" placeholder="15min" minutos={acab} onMinutos={setAcab} className={pequeno} />
        </label>
      </div>
      <select value={filamentoId} onChange={(e) => setFilamentoId(e.target.value)} className={pequeno} aria-label="Filamento">
        <option value="">Sem filamento</option>
        {rolos.map((f) => (
          <option key={f.id} value={f.id}>
            {f.material} {f.cor}
            {f.marca ? ` · ${f.marca}` : ""}
          </option>
        ))}
      </select>
      <div className="flex flex-col gap-2 text-sm sm:flex-row sm:items-center">
        <span className="text-cinza/70">
          Custo {reais(c.total)} · estimado <b className="text-roxo">{reais(c.precoEstimado)}</b>
        </span>
        <input type="number" step="0.01" min="0" inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="Preço manual" aria-label="Preço manual (deixe vazio para o automático)" className={`${pequeno} sm:ml-auto sm:w-32`} />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={!descricao.trim()}
          onClick={() =>
            onAdicionar({
              produto_id: null,
              descricao: descricao.trim(),
              quantidade: 1,
              preco_unitario: preco.trim() ? n(preco) : c.precoEstimado,
              preco_manual: !!preco.trim(),
              ...base,
              custo_unitario: c.total,
            })
          }
          className="min-h-11 rounded-lg bg-roxo px-5 text-sm font-bold text-white disabled:opacity-50"
        >
          Adicionar
        </button>
        <button type="button" onClick={onCancelar} className="min-h-11 rounded-lg px-4 text-sm font-semibold text-cinza/75">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function OpcoesRolos({ rolos }: { rolos: FilamentoResumo[] }) {
  return rolos.map((f) => (
    <option key={f.id} value={f.id}>
      {f.material} {f.cor}
      {f.marca ? ` · ${f.marca}` : ""}
    </option>
  ));
}

/**
 * Filamentos da peça. Cada cor tem o seu peso por peça (o Total do Bambu Studio); a soma vai para peso_g.
 * Guardado como: filamento_id = cor 1, cores = cores 2..n (peso + rolo), peso_g = soma.
 * Com "peças em outra cor", cada variação tem quantidade e o rolo de CADA cor
 * (variacoes[].filamento_id = cor 1, variacoes[].extras[k] = cor k+2); os pesos valem para todas.
 * purga_g ficou no banco só por compatibilidade (sempre 0 em itens novos).
 */
function Cores({
  item,
  rolos,
  onMudar,
}: {
  item: ItemPedido;
  rolos: FilamentoResumo[];
  onMudar: (m: Partial<Pick<ItemPedido, "filamento_id" | "cores" | "purga_g" | "peso_g" | "variacoes" | "quantidade">>) => void;
}) {
  const cores = item.cores;
  const vars = item.variacoes;
  const gExtras = cores.reduce((s, c) => s + (c.peso_g || 0), 0);
  const gPrincipal = Math.max(item.peso_g - gExtras - item.purga_g, 0);
  const total = (principal: number, extras: CorExtra[]) => principal + extras.reduce((s, c) => s + (c.peso_g || 0), 0) + item.purga_g;
  const fmt = (g: number) => `${Math.round(g * 100) / 100} g`;

  // cores da peça
  const mudarCor = (k: number, m: Partial<CorExtra>) => {
    const novas = cores.map((c, j) => (j === k ? { ...c, ...m } : c));
    onMudar({ cores: novas, peso_g: total(gPrincipal, novas) });
  };
  const addCor = () =>
    onMudar({
      cores: [...cores, { filamento_id: null, peso_g: 0 }],
      ...(vars.length ? { variacoes: vars.map((v) => ({ ...v, extras: [...extrasDe(v), null] })) } : {}),
    });
  const tirarCor = (k: number) => {
    const novas = cores.filter((_, j) => j !== k);
    onMudar({
      cores: novas,
      peso_g: total(gPrincipal, novas),
      ...(vars.length ? { variacoes: vars.map((v) => ({ ...v, extras: extrasDe(v).filter((_, j) => j !== k) })) } : {}),
    });
  };

  // peças iguais em cores diferentes
  const extrasDe = (v: Variacao) => cores.map((c, k) => v.extras?.[k] ?? null);
  const mudarVar = (k: number, m: Partial<Variacao>) => onMudar({ variacoes: vars.map((v, j) => (j === k ? { ...v, ...m } : v)) });
  const addVar = () =>
    onMudar({
      variacoes: [
        ...(vars.length ? vars : [{ filamento_id: item.filamento_id, quantidade: item.quantidade, extras: cores.map((c) => c.filamento_id) }]),
        { filamento_id: null, quantidade: 1, extras: cores.map(() => null) },
      ],
    });
  const tirarVar = (k: number) => {
    const novas = vars.filter((_, j) => j !== k);
    if (novas.length !== 1) return onMudar({ variacoes: novas });
    // sobrou uma variação só: volta a ser um item normal com as cores dela
    const v = novas[0];
    onMudar({
      variacoes: [],
      filamento_id: v.filamento_id,
      quantidade: Math.max(1, v.quantidade),
      cores: cores.map((c, j) => ({ ...c, filamento_id: v.extras?.[j] ?? c.filamento_id })),
    });
  };

  const rotuloCor = (k: number) => (cores.length ? `Cor ${k + 1}` : "Filamento");
  const select = (valor: string | null, aoMudar: (id: string | null) => void, rotulo: string, vazio = "Escolha o rolo...") => (
    <select value={valor ?? ""} onChange={(e) => aoMudar(e.target.value || null)} className={`${pequeno} min-w-0 flex-1`} aria-label={rotulo}>
      <option value="">{vazio}</option>
      <OpcoesRolos rolos={rolos} />
    </select>
  );

  return (
    <div className="space-y-2">
      {vars.length === 0 ? (
        <>
          <Linha
            rolo={item.filamento_id}
            rotulo={rotuloCor(0)}
            gramas={gPrincipal}
            rolos={rolos}
            vazio="Sem filamento (não dá baixa)"
            onRolo={(id) => onMudar({ filamento_id: id })}
            onGramas={(g) => onMudar({ peso_g: total(g, cores) })}
          />
          {cores.map((c, k) => (
            <Linha
              key={k}
              rolo={c.filamento_id}
              rotulo={`Cor ${k + 2}`}
              gramas={c.peso_g}
              rolos={rolos}
              vazio="Escolha o rolo..."
              onRolo={(id) => mudarCor(k, { filamento_id: id })}
              onGramas={(g) => mudarCor(k, { peso_g: g })}
              onRemover={() => tirarCor(k)}
            />
          ))}
        </>
      ) : (
        <>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-cinza/55">Peso de cada cor ({porBandeja(item) > 1 ? "por bandeja" : "por peça"})</p>
          <Linha rotulo={rotuloCor(0)} gramas={gPrincipal} onGramas={(g) => onMudar({ peso_g: total(g, cores) })} />
          {cores.map((c, k) => (
            <Linha key={k} rotulo={`Cor ${k + 2}`} gramas={c.peso_g} onGramas={(g) => mudarCor(k, { peso_g: g })} onRemover={() => tirarCor(k)} />
          ))}

          <p className="pt-1 text-[11px] font-semibold uppercase tracking-wide text-cinza/55">Peças</p>
          {vars.map((v, k) => (
            <div key={k} className="space-y-1.5 rounded-md bg-zinc-50 p-2">
              <div className="flex items-center gap-2">
                <span className="flex-1 text-xs font-semibold">Variação {k + 1}</span>
                <label className="flex items-center gap-1 text-xs text-cinza/60">
                  <input
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={v.quantidade || ""}
                    onChange={(e) => mudarVar(k, { quantidade: Math.max(0, Math.round(n(e.target.value))) })}
                    className={`${curto} w-16 text-center`}
                    aria-label={`Quantidade da variação ${k + 1}`}
                  />
                  un
                </label>
                <button type="button" onClick={() => tirarVar(k)} className="grid size-9 shrink-0 place-items-center text-sm text-cinza/60 hover:text-red-600" aria-label={`Remover variação ${k + 1}`}>
                  ✕
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:flex-nowrap">
                {cores.length > 0 && <span className="w-full shrink-0 text-[11px] text-cinza/60 sm:w-12">Cor 1</span>}
                {select(v.filamento_id, (id) => mudarVar(k, { filamento_id: id }), `Variação ${k + 1}, ${rotuloCor(0)}`)}
              </div>
              {cores.map((_, j) => (
                <div key={j} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 sm:flex-nowrap">
                  <span className="w-full shrink-0 text-[11px] text-cinza/60 sm:w-12">Cor {j + 2}</span>
                  {select(extrasDe(v)[j], (id) => mudarVar(k, { extras: extrasDe(v).map((x, i) => (i === j ? id : x)) }), `Variação ${k + 1}, cor ${j + 2}`)}
                </div>
              ))}
            </div>
          ))}
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="flex flex-wrap gap-1.5">
          <button type="button" onClick={addVar} className="inline-flex min-h-[34px] items-center rounded-full bg-roxo-claro px-2.5 font-bold text-roxo">
            + Peças em outra cor
          </button>
          <button type="button" onClick={addCor} className="inline-flex min-h-[34px] items-center rounded-full bg-roxo-claro px-2.5 font-bold text-roxo">
            + Cor na mesma peça
          </button>
        </span>
        {cores.length > 0 && <span className="text-cinza/50">Use o Total de cada filamento do Bambu Studio</span>}
      </div>
      <p className="flex justify-between pt-0.5 text-xs">
        <span className="text-cinza/60">Peso total</span>
        <b className="tabular-nums">{fmt(item.peso_g)} {porBandeja(item) > 1 ? "por bandeja" : "por peça"}</b>
      </p>
    </div>
  );
}

function Linha({
  rolo = null,
  rotulo,
  gramas,
  rolos,
  vazio,
  onRolo,
  onGramas,
  onRemover,
}: {
  rolo?: string | null;
  rotulo: string;
  gramas: number;
  rolos?: FilamentoResumo[];
  vazio?: string;
  onRolo?: (id: string | null) => void;
  onGramas: (g: number) => void;
  onRemover?: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
      {rolos && onRolo ? (
        <>
          <span className="hidden w-14 shrink-0 text-xs text-cinza/60 sm:block">{rotulo}</span>
          {/* no celular o rolo ocupa a linha toda, senão o nome fica cortado */}
          <select value={rolo ?? ""} onChange={(e) => onRolo(e.target.value || null)} className={`${pequeno} sm:min-w-0 sm:flex-1`} aria-label={rotulo}>
            <option value="">{vazio}</option>
            <OpcoesRolos rolos={rolos} />
          </select>
          <span className="flex-1 text-xs text-cinza/70 sm:hidden">{rotulo}</span>
        </>
      ) : (
        <span className="min-w-0 flex-1 text-xs text-cinza/70">{rotulo}</span>
      )}
      <label className="flex shrink-0 items-center gap-1 text-xs text-cinza/60">
        <input
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          value={gramas ? Math.round(gramas * 100) / 100 : ""}
          onChange={(e) => onGramas(Math.max(0, n(e.target.value)))}
          className={`${curto} w-20 text-right`}
          aria-label={`Gramas por peça (${rotulo})`}
        />
        g
      </label>
      {onRemover ? (
        <button type="button" onClick={onRemover} className="grid size-9 shrink-0 place-items-center text-sm text-cinza/60 hover:text-red-600" aria-label={`Remover ${rotulo}`}>
          ✕
        </button>
      ) : (
        <span className="size-9 shrink-0" aria-hidden />
      )}
    </div>
  );
}
