import { FormCliente } from "../FormCliente";

export default function NovoClientePage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-4 text-xl font-bold">Novo cliente</h1>
      <FormCliente />
    </div>
  );
}
