"use client";

import { useActionState } from "react";
import { AvisoErro, BotoesForm, Campo, ROTULO, ariaErro, classeCampo, useFocoNoErro } from "@/components/Campo";
import { salvarFilamento } from "./actions";
import { MATERIAIS, type Filamento } from "./tipos";

export function FormFilamento({ filamento }: { filamento?: Filamento }) {
  const [estado, acao, salvando] = useActionState(salvarFilamento, {});
  const ref = useFocoNoErro(estado);
  // depois de um erro, os campos voltam com o que foi digitado
  const v = estado.valores;
  const e = estado.campos ?? {};

  return (
    <form ref={ref} action={acao} noValidate className="space-y-4 rounded-lg border border-linha bg-superficie p-4 md:p-6">
      {filamento && <input type="hidden" name="id" value={filamento.id} />}

      <div className="grid grid-cols-2 gap-3">
        <Campo nome="material" rotulo="Material" obrigatorio erro={e.material}>
          <input
            id="material"
            name="material"
            list="materiais"
            autoComplete="off"
            defaultValue={v?.material ?? filamento?.material ?? "PLA"}
            className={classeCampo(e.material)}
            {...ariaErro("material", e.material)}
          />
          <datalist id="materiais">
            {MATERIAIS.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </Campo>
        <Campo nome="marca" rotulo="Marca">
          <input id="marca" name="marca" autoComplete="off" placeholder="Bambu, Voolt..." defaultValue={v?.marca ?? filamento?.marca ?? ""} className={classeCampo()} />
        </Campo>
      </div>

      <div className="grid grid-cols-[1fr_auto] gap-3">
        <Campo nome="cor" rotulo="Cor" obrigatorio erro={e.cor}>
          <input id="cor" name="cor" autoComplete="off" placeholder="Preto, Roxo..." defaultValue={v?.cor ?? filamento?.cor} className={classeCampo(e.cor)} {...ariaErro("cor", e.cor)} />
        </Campo>
        <Campo nome="cor_hex" rotulo="Amostra">
          <input
            id="cor_hex"
            name="cor_hex"
            type="color"
            defaultValue={v?.cor_hex ?? filamento?.cor_hex ?? "#7137c8"}
            className="mt-1.5 block h-[46px] w-16 cursor-pointer rounded-md border border-zinc-300 bg-superficie p-1"
          />
        </Campo>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Campo nome="preco_kg" rotulo="Preço por kg (R$)" obrigatorio erro={e.preco_kg}>
          <input
            id="preco_kg"
            name="preco_kg"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            placeholder="0,00"
            defaultValue={v?.preco_kg ?? filamento?.preco_kg}
            className={classeCampo(e.preco_kg)}
            {...ariaErro("preco_kg", e.preco_kg)}
          />
        </Campo>
        {filamento ? (
          <div>
            <p className={ROTULO}>Estoque</p>
            <p className="mt-1.5 rounded-md border border-linha bg-zinc-50 px-3 py-2.5">{Math.round(filamento.gramas_restantes)} g</p>
            <p className="mt-1 text-xs text-cinza/55">Altere pelo ajuste abaixo.</p>
          </div>
        ) : (
          <Campo nome="gramas_restantes" rotulo="Gramas no rolo" erro={e.gramas_restantes}>
            <input
              id="gramas_restantes"
              name="gramas_restantes"
              type="number"
              step="1"
              min="0"
              inputMode="numeric"
              defaultValue={v?.gramas_restantes ?? 1000}
              className={classeCampo(e.gramas_restantes)}
              {...ariaErro("gramas_restantes", e.gramas_restantes)}
            />
          </Campo>
        )}
      </div>

      <AvisoErro texto={estado.erro} />
      <BotoesForm salvando={salvando} voltar="/filamentos" />
    </form>
  );
}
