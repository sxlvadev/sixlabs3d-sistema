import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

async function UsuarioLogado() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return <>Logado como {user?.email}</>;
}

export default function Inicio() {
  return (
    <div>
      <h1 className="text-xl font-bold">Olá! 👋</h1>
      <p className="mt-1 text-sm text-cinza/70">
        <Suspense fallback="Carregando...">
          <UsuarioLogado />
        </Suspense>
      </p>
      <div className="mt-6 rounded-xl bg-white p-8 text-center text-cinza/70 shadow-sm">
        O painel com atrasados, entregas e faturamento chega na Etapa 9.
      </div>
    </div>
  );
}
