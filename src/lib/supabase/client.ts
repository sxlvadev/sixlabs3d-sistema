import { createBrowserClient } from "@supabase/ssr";

/** Cliente no navegador (usado só para upload de fotos) */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
