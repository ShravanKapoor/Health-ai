import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { lookupBarcode } from "@/lib/foods/online";
import { allow, RULES } from "@/lib/rate-limit";

/** Barcode lookup for signed-in people (Open Food Facts, free). */
export async function GET(req: NextRequest) {
  if (!isSupabaseConfigured) return NextResponse.json({ error: "Not configured." }, { status: 503 });
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!(await allow(supabase, RULES.foodSearch, { userId: String(data.claims.sub) })))
    return NextResponse.json({ error: "Too many lookups. Wait a minute and try again." }, { status: 429, headers: { "Retry-After": "60" } });
  const code = (req.nextUrl.searchParams.get("code") ?? "").replace(/\D/g, "");
  if (code.length < 6 || code.length > 14) return NextResponse.json({ error: "That doesn't look like a barcode." }, { status: 400 });
  try {
    const food = await lookupBarcode(code);
    if (!food) return NextResponse.json({ error: "We couldn't find that product. Try searching by name, or add it as a custom food." }, { status: 404 });
    return NextResponse.json({ food }, { headers: { "Cache-Control": "private, max-age=3600" } });
  } catch {
    return NextResponse.json({ error: "The product database didn't answer. Try again in a moment." }, { status: 502 });
  }
}
