import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decrypt } from "@/lib/wearables/crypto";

/** Revokes Google access and deletes the stored token and synced activity. */
export async function POST() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const { data: conn } = await admin.from("wearable_connections").select("refresh_token_enc").eq("user_id", data.user.id).eq("provider", "google_health").maybeSingle();
  if (conn) {
    try { await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(decrypt(conn.refresh_token_enc))}`, { method: "POST", signal: AbortSignal.timeout(8000) }); } catch { /* still delete locally */ }
  }
  await admin.from("wearable_connections").delete().eq("user_id", data.user.id).eq("provider", "google_health");
  await admin.from("activity_logs").delete().eq("user_id", data.user.id).eq("source", "google_health");
  return NextResponse.json({ ok: true });
}
