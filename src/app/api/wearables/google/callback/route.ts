import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encrypt } from "@/lib/wearables/crypto";
import { exchangeCode } from "@/lib/wearables/google";
import { syncGoogleHealth } from "@/lib/wearables/sync";

export async function GET(req: NextRequest) {
  const done = (status: string) => {
    const res = NextResponse.redirect(new URL(`/dashboard?wearable=${status}`, req.nextUrl.origin));
    res.cookies.delete({ name: "gh_state", path: "/api/wearables/google" });
    return res;
  };
  const q = req.nextUrl.searchParams;
  if (q.get("error")) return done("cancelled");
  const [state, uid] = (req.cookies.get("gh_state")?.value ?? "").split(".");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!state || state !== q.get("state") || !data.user || data.user.id !== uid) return done("error");
  const admin = createAdminClient();
  if (!admin) return done("not-configured");
  try {
    const tok = await exchangeCode(q.get("code") ?? "", `${req.nextUrl.origin}/api/wearables/google/callback`);
    if (!tok.refresh_token) return done("error");
    const { error } = await admin.from("wearable_connections").upsert({ user_id: uid, provider: "google_health", refresh_token_enc: encrypt(tok.refresh_token), connected_at: new Date().toISOString() }, { onConflict: "user_id,provider" });
    if (error) return done(error.code === "PGRST205" || error.code === "42P01" ? "setup" : "error");
    await syncGoogleHealth(uid, req.cookies.get("tz")?.value ? decodeURIComponent(req.cookies.get("tz")!.value) : null).catch((e) => console.error("[wearables] first sync", (e as Error).message));
    return done("connected");
  } catch (e) {
    console.error("[wearables] callback", (e as Error).message);
    return done("error");
  }
}
