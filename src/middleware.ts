import { NextResponse, type NextRequest } from "next/server";

const COOKIE_NAME = "mada_admin_session";

// En-têtes de sécurité appliqués à toutes les réponses.
// (Volontairement sans HSTS ni CSP stricte, qui peuvent bloquer
// l'accès sur un domaine mutualisé comme *.arena.site.)
function withSecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()"
  );
  return res;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Protection des pages admin (hors page de connexion)
  const isAdminPage =
    pathname.startsWith("/admin") && pathname !== "/admin/login";

  if (isAdminPage) {
    const hasCookie = Boolean(req.cookies.get(COOKIE_NAME)?.value);
    if (!hasCookie) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      return withSecurityHeaders(NextResponse.redirect(url));
    }
  }

  return withSecurityHeaders(NextResponse.next());
}

export const config = {
  // Applique le middleware à tout sauf aux fichiers statiques
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
