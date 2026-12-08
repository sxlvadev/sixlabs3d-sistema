export function EmBreve({ titulo, etapa }: { titulo: string; etapa: number }) {
  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">{titulo}</h1>
      <div className="rounded-lg bg-superficie p-8 text-center text-cinza/70 border border-linha">
        Em construção — chega na Etapa {etapa}.
      </div>
    </div>
  );
}
