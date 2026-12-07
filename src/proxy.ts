import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase/env";
import { buildCsp } from "@/lib/csp";

const PROTECTED = ["/dashboard", "/onboarding"];
const GUEST_ONLY = ["/login", "/signup"];

const matches = (path: string, list: string[]) =>
  list.some((p) => path === p || path.startsWith(p + "/"));

/**
 * Runs before every page: refreshes the Supabase session cookie and
 * keeps signed-out visitors out of the app.
 */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce, supabaseUrl);
  // Pass the nonce to the renderer (Next.js reads it from the CSP request header) and send the policy to the browser.
  const next = () => {
    const h = new Headers(request.headers);
    h.set("x-nonce", nonce);
    h.set("content-security-policy", csp);
    const r = NextResponse.next({ request: { headers: h } });
    r.headers.set("Content-Security-Policy", csp);
    return r;
  };
  let response = next();

  // If Supabase falls back to the Site URL, the sign-in code lands on "/".
  // Send it on to the callback so the login still completes.
  const code = request.nextUrl.searchParams.get("code");
  if (path === "/" && code) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/callback";
    url.search = "";
    url.searchParams.set("code", code);
    url.searchParams.set("next", "/dashboard");
    return NextResponse.redirect(url);
  }

  if (!isSupabaseConfigured) {
    if (matches(path, PROTECTED)) return redirectTo(request, "/login", path);
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = next();
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // getClaims() verifies the JWT, so a forged cookie never counts as signed in.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);

  if (!signedIn && matches(path, PROTECTED)) return withCookies(redirectTo(request, "/login", path), response);
  if (signedIn && matches(path, GUEST_ONLY)) return withCookies(redirectTo(request, "/dashboard"), response);

  return response;
}

function redirectTo(request: NextRequest, to: string, next?: string) {
  const url = request.nextUrl.clone();
  url.pathname = to;
  url.search = "";
  if (next) url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

function withCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((c) => target.cookies.set(c));
  return target;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|offline|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
