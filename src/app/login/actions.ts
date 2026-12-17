"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_MANTER } from "@/lib/supabase/sessao";
import { createClient } from "@/lib/supabase/server";

export type EstadoLogin = { erro?: string; email?: string };

export async function entrar(
  _anterior: EstadoLogin,
  form: FormData,
): Promise<EstadoLogin> {
  const manter = form.get("manter") === "on";
  const supabase = await createClient({ manter });
  const email = String(form.get("email") ?? "");
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: String(form.get("senha") ?? ""),
  });
  // devolve o e-mail para o campo não ficar vazio depois do erro
  if (error) return { erro: "E-mail ou senha incorretos.", email };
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
