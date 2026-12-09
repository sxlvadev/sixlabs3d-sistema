"use server";

import { createClient } from "@/lib/supabase/server";
import { lerImpressora, type StatusImpressora } from "@/lib/impressora";

export async function statusImpressora(): Promise<StatusImpressora> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { online: false, erro: "Sem login" };
  return lerImpressora();
}
