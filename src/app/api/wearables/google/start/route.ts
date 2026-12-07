import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { SCOPE, googleHealthConfigured } from "@/lib/wearables/google";

/** Sends the person to Google to allow read-only access to their activity data. */
export async function GET(req: NextRequest) {
  const back = new URL("/dashboard?wearable=", req.nextUrl.origin);
  if (!googleHealthConfigured()) return NextResponse.redirect(back + "not-configured");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL("/login", req.nextUrl.origin));
  const state = randomBytes(24).toString("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_HEALTH_CLIENT_ID!,
    redirect_uri: `${req.nextUrl.origin}/api/wearables/google/callback`,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set("gh_state", `${state}.${data.user.id}`, { httpOnly: true, secure: true, sameSite: "lax", path: "/api/wearables/google", maxAge: 600 });
  return res;
}
