export function BarraEstoque({ gramas, minimo }: { gramas: number; minimo: number }) {
  // escala visual: 1 rolo = 1000 g; o risco marca o mínimo
  const pct = Math.max(0, Math.min(100, (gramas / 1000) * 100));
  const baixo = gramas < minimo;
  return (
    <div className="relative h-2 w-full rounded-full bg-zinc-100">
      <div
        className={`h-full rounded-full ${baixo ? "bg-red-600" : gramas < minimo * 2 ? "bg-amber-400" : "bg-roxo"}`}
        style={{ width: `${pct}%` }}
      />
      <span
        className="absolute -top-[3px] h-3.5 w-0.5 bg-cinza/50"
        style={{ left: `${Math.min(100, minimo / 10)}%` }}
        title={`mínimo ${minimo} g`}
        aria-hidden
      />
    </div>
  );
}
