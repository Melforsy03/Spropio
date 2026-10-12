import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Refresca la sesión de Supabase en cada navegación y hace la comprobación optimista
// de "hay sesión" en las áreas privadas. Los permisos por rol se validan en el servidor
// (src/lib/auth.ts), nunca solo aquí.
const PRIVATE = ["/admin", "/cuenta", "/panel"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  // getClaims verifica el JWT localmente (claves asimétricas) y refresca el token si venció.
  const { data } = await supabase.auth.getClaims();
  const { pathname, search } = request.nextUrl;

  if (!data?.claims && PRIVATE.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/ingresar";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // Todo salvo estáticos, imágenes y el endpoint de estadísticas.
  matcher: ["/((?!_next/static|_next/image|vendor/|demo/|brand/|api/track|api/cron|favicon.ico|icon.svg|apple-icon.png|.*\\.(?:svg|png|jpg|jpeg|webp|avif|ico|mjs)$).*)"],
};
