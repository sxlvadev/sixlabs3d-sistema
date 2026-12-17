/** Esqueleto genérico enquanto a tela carrega (lista de blocos em cinza, sem texto piscando) */
export function Carregando({ linhas = 4 }: { linhas?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="rounded-lg border border-linha bg-superficie p-3">
          <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-100" />
          <div className="mt-2.5 h-2.5 w-1/3 animate-pulse rounded bg-zinc-100" />
        </div>
      ))}
    </div>
  );
}
