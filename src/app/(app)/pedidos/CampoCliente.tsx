"use client";

import { useId, useState } from "react";
import { chaveNome } from "./tipos";

type Cliente = { id: string; nome: string };

/**
 * Nome do cliente com sugestões do cadastro. A sugestão nunca é obrigatória:
 * o que estiver escrito vale. Nome que não está no cadastro vira cliente novo ao salvar.
 * Manda `cliente_nome` e, se o nome é de um cliente cadastrado, `cliente_id`.
 */
export function CampoCliente({
  clientes,
  inicial,
  className,
}: {
  clientes: Cliente[];
  inicial: string | null;
  className: string;
}) {
  const [texto, setTexto] = useState(
    () => clientes.find((c) => c.id === inicial)?.nome ?? "",
  );
  // escolhido na lista (distingue dois clientes com o mesmo nome); vale enquanto o texto for o nome dele
  const [escolhido, setEscolhido] = useState<string | null>(inicial);
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(-1);
  const id = useId();

  const busca = chaveNome(texto);
  const sugestoes = busca
    ? clientes
        .filter((c) => chaveNome(c.nome).includes(busca))
        .sort(
          (a, b) =>
            Number(chaveNome(b.nome).startsWith(busca)) -
              Number(chaveNome(a.nome).startsWith(busca)) ||
            a.nome.localeCompare(b.nome),
        )
        .slice(0, 6)
    : [];
  const doCadastro =
    clientes.find((c) => c.id === escolhido && chaveNome(c.nome) === busca) ??
    clientes.find((c) => chaveNome(c.nome) === busca);
  // não sugere o que já está escrito igualzinho
  const lista = sugestoes.filter(
    (c) => !(doCadastro && c.id === doCadastro.id && sugestoes.length === 1),
  );
  const mostrar = aberto && lista.length > 0;

  function escolher(c: Cliente) {
    setTexto(c.nome);
    setEscolhido(c.id);
    setAberto(false);
    setAtivo(-1);
  }

  return (
    <div>
      <input type="hidden" name="cliente_id" value={doCadastro?.id ?? ""} />
      {/* a lista sai colada embaixo do campo, como continuação dele */}
      <div className="relative mt-1">
        <input
          name="cliente_nome"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setAberto(true);
            setAtivo(-1);
          }}
          onFocus={() => setAberto(true)}
          onBlur={() => setAberto(false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && lista.length) {
              e.preventDefault();
              setAberto(true);
              setAtivo((a) => (a + 1) % lista.length);
            } else if (e.key === "ArrowUp" && lista.length) {
              e.preventDefault();
              setAtivo((a) => (a <= 0 ? lista.length - 1 : a - 1));
            } else if (e.key === "Escape") {
              setAberto(false);
            } else if (e.key === "Enter") {
              // Enter aqui nunca envia o pedido; só escolhe a sugestão marcada
              e.preventDefault();
              if (mostrar && ativo >= 0) escolher(lista[ativo]);
              else setAberto(false);
            }
          }}
          placeholder="Nome do cliente"
          autoComplete="off"
          autoCapitalize="words"
          role="combobox"
          aria-label="Cliente"
          aria-autocomplete="list"
          aria-expanded={mostrar}
          aria-controls={`${id}-lista`}
          aria-activedescendant={
            mostrar && ativo >= 0 ? `${id}-${ativo}` : undefined
          }
          className={`${className.replace(/\bmt-1\b/, "")} ${mostrar ? "rounded-b-none focus:ring-0" : ""}`}
        />
        {mostrar && (
          <ul
            id={`${id}-lista`}
            role="listbox"
            className="absolute inset-x-0 top-full z-20 -mt-px max-h-72 overflow-y-auto rounded-b-lg border border-roxo border-t-zinc-200 bg-superficie p-1 shadow-[0_10px_20px_-8px_rgb(0_0_0/0.2)]"
          >
            {lista.map((c, k) => (
              <li
                key={c.id}
                id={`${id}-${k}`}
                role="option"
                aria-selected={k === ativo}
                onMouseEnter={() => setAtivo(k)}
                // mousedown: escolhe antes do campo perder o foco e fechar a lista
                onMouseDown={(e) => {
                  e.preventDefault();
                  escolher(c);
                }}
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 text-base transition-colors md:text-sm ${k === ativo ? "bg-roxo-claro text-roxo" : "text-cinza"}`}
              >
                <span
                  aria-hidden
                  className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${k === ativo ? "bg-roxo text-white" : "bg-roxo-claro text-roxo"}`}
                >
                  {iniciais(c.nome)}
                </span>
                <span className="truncate">{destacar(c.nome, busca)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-1 text-xs font-normal text-cinza/55">
        {!texto.trim()
          ? "Sem cliente"
          : doCadastro
            ? "Cliente do cadastro"
            : "Cliente novo: será cadastrado ao salvar"}
      </p>
    </div>
  );
}

function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/);
  return (
    (p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")
  ).toUpperCase();
}

/** Deixa em negrito o trecho digitado (comparando sem acento) */
function destacar(nome: string, busca: string) {
  if (!busca) return nome;
  // chaveNome tira acentos e junta espaços; casa letra a letra quando o tamanho bate
  const base = nome
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
  if (base.length !== nome.length) return nome;
  const i = base.indexOf(busca);
  if (i < 0) return nome;
  return (
    <>
      {nome.slice(0, i)}
      <strong className="font-semibold">
        {nome.slice(i, i + busca.length)}
      </strong>
      {nome.slice(i + busca.length)}
    </>
  );
}
