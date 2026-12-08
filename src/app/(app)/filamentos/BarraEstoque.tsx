export function BarraEstoque({ gramas, minimo }: { gramas: number; minimo: number }) {
  // escala visual: 1 rolo = 1000 g
  const pct = Math.max(0, Math.min(100, (gramas / 1000) * 100));
  const baixo = gramas < minimo;
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
      <div
        className={`h-full rounded-full ${baixo ? "bg-red-500" : gramas < minimo * 2 ? "bg-amber-400" : "bg-roxo"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
