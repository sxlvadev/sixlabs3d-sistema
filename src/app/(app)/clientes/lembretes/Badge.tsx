import { Suspense } from "react";
import { lerLembretes } from "./dados";
import { paraHoje } from "./lembretes";

async function Numero() {
  const n = paraHoje((await lerLembretes())?.lista ?? []).length;
  if (!n) return null;
  return (
    <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-roxo px-1 text-[10px] font-extrabold text-white">
      {n}
      <span className="sr-only"> {n === 1 ? "lembrete" : "lembretes"} para hoje</span>
    </span>
  );
}

/** Quantos lembretes pedem atenção hoje (menu e aba) */
export const BadgeLembretes = () => (
  <Suspense fallback={null}>
    <Numero />
  </Suspense>
);
