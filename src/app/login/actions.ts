"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_MANTER } from "@/lib/supabase/sessao";
import { createClient } from "@/lib/supabase/server";

export type EstadoLogin = { erro?: string };

export async function entrar(
  _anterior: EstadoLogin,
  form: FormData,
): Promise<EstadoLogin> {
  const manter = form.get("manter") === "on";
  const supabase = await createClient({ manter });
  const { error } = await supabase.auth.signInWithPassword({
    email: String(form.get("email") ?? ""),
    password: String(form.get("senha") ?? ""),
  });
  if (error) return { erro: "E-mail ou senha incorretos." };
  (await cookies()).set(COOKIE_MANTER, manter ? "1" : "0", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(manter ? { maxAge: 60 * 60 * 24 * 400 } : {}),
  });
  redirect("/");
}

export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
