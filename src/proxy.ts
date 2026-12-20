import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_MANTER, ajustarValidade, querManter } from "@/lib/supabase/sessao";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const manter = querManter(request.cookies.get(COOKIE_MANTER)?.value);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista) => {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          lista.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, ajustarValidade(options, manter)),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const naLogin = request.nextUrl.pathname.startsWith("/login");

  // links que vão nos e-mails: quem recebe não tem login
  const doEmail = request.nextUrl.pathname.startsWith("/email/");

  if (!user && !naLogin && !doEmail) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (user && naLogin) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|marca/|.*\\.(?:png|webp|svg|jpg|jpeg)$).*)",
  ],
};
