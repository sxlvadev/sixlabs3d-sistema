"use client";

export function BotaoExcluir({ id, numero, acao }: { id: string; numero: number; acao: (f: FormData) => Promise<void> }) {
  return (
    <form
      action={acao}
      onSubmit={(e) => {
        if (!confirm(`Excluir o pedido #${numero}? Isso não pode ser desfeito.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="text-sm text-red-600 hover:underline">Excluir pedido</button>
    </form>
  );
}
