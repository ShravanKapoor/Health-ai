import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { reportError } from "@/lib/report-error";
import { allow, clientIp, RULES } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { memoryHit } from "@/lib/rate-limit-core";

const schema = z.object({
  message: z.string().max(1000),
  type: z.string().max(100).optional(),
  stack: z.string().max(4000).optional(),
  path: z.string().max(300).optional(),
  digest: z.string().max(100).optional(),
});

/** Browser errors are posted here and forwarded to the error reporter (the DSN stays on the server). */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin) return new NextResponse(null, { status: 403 });
  const ip = await clientIp();
  const ok = isSupabaseConfigured ? await allow(await createClient(), RULES.errorReport, { anon: ip }) : memoryHit(`err:${ip}`, RULES.errorReport.max, RULES.errorReport.windowSec);
  if (!ok) return new NextResponse(null, { status: 429 });
  const text = await req.text();
  if (text.length > 8000) return new NextResponse(null, { status: 413 });
  let json: unknown;
  try { json = JSON.parse(text); } catch { return new NextResponse(null, { status: 400 }); }
  const p = schema.safeParse(json);
  if (!p.success) return new NextResponse(null, { status: 400 });
  await reportError({ ...p.data, source: "client" });
  return new NextResponse(null, { status: 204 });
}
