import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { COOKIE_MANTER, ajustarValidade, querManter } from "./sessao";

export async function createClient(opcoes?: { manter?: boolean }) {
  const cookieStore = await cookies();
  const manter = opcoes?.manter ?? querManter(cookieStore.get(COOKIE_MANTER)?.value);
  // o cliente do Supabase lê Date.now() (expiração da sessão): avisa o Next que é por requisição
  await io();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (lista) => {
          try {
            lista.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, ajustarValidade(options, manter)),
            );
          } catch {
            // chamado de um Server Component: o proxy atualiza a sessão
          }
        },
      },
    },
  );
}
