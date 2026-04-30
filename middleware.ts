import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/* =============================================================
   Auth middleware
   -------------------------------------------------------------
   Runs on the EDGE before any matched route is rendered.

   What it does:
     • If the user has an `accessToken` cookie  → let the request
       continue (the actual validity is checked by the API; if
       the token is expired, the axios interceptor will refresh
       it on the next 401).
     • If no cookie                             → redirect to
       /sign-in?next=<the path they tried to visit>.

   What it does NOT do:
     • It does not check expiry. We trust the API + the axios
       interceptor's refresh flow to handle expired tokens.
     • It does not call /refresh itself. Middleware should be
       fast and side-effect free.
   ============================================================= */

export function middleware(req: NextRequest) {
  const accessToken = req.cookies.get("accessToken")?.value;

  // No token → kick the user to sign-in, remembering where they
  // were trying to go so we can send them back after login.
  if (!accessToken) {
    const url = req.nextUrl.clone();
    url.pathname = "/sign-in";
    url.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

// `matcher` tells Next.js which routes the middleware should run for.
// We protect everything under /dashboard.
export const config = {
  matcher: ["/dashboard/:path*"],
};
