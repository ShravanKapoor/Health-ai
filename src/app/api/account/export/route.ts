import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { collectUserData } from "@/lib/account";
import { allow, RULES } from "@/lib/rate-limit";

/** "Download my data": a JSON file with the signed-in person's account and every log. */
export async function GET() {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data: auth, error: authErr } = await supabase.auth.getUser();
  if (authErr || !auth.user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const user = auth.user;
  if (!(await allow(supabase, RULES.export, { userId: user.id })))
    return NextResponse.json({ error: "You've downloaded your data a lot this hour. Try again later." }, { status: 429 });

  try {
    const tables = await collectUserData(supabase, user.id);
    const body = {
      exported_at: new Date().toISOString(),
      format: "health-ai-export/1",
      account: { id: user.id, email: user.email, created_at: user.created_at, providers: user.app_metadata?.providers ?? [] },
      ...tables,
    };
    const day = new Date().toISOString().slice(0, 10);
    return new NextResponse(JSON.stringify(body, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="health-ai-data-${day}.json"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    console.error("[export] failed", e);
    return NextResponse.json({ error: "Couldn't build your export. Please try again." }, { status: 500 });
  }
}
