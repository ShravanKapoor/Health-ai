import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { syncGoogleHealth } from "@/lib/wearables/sync";

export const maxDuration = 30;

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  try {
    const tz = req.cookies.get("tz")?.value;
    const r = await syncGoogleHealth(data.user.id, tz ? decodeURIComponent(tz) : null);
    return NextResponse.json(r);
  } catch (e) {
    console.error("[wearables] sync", (e as Error).message);
    return NextResponse.json({ error: "Couldn't sync with Google Health right now." }, { status: 502 });
  }
}
