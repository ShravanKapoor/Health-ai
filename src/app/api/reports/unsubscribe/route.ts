import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkUnsub } from "@/lib/email/token";

async function unsubscribe(req: NextRequest) {
  const u = req.nextUrl.searchParams.get("u") ?? "";
  const t = req.nextUrl.searchParams.get("t") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(u) || !checkUnsub(u, t)) return false;
  const admin = createAdminClient();
  if (!admin) return false;
  const { error } = await admin.from("profiles").update({ weekly_email: false }).eq("id", u);
  return !error;
}

const page = (ok: boolean) => new NextResponse(
  `<!doctype html><meta name="viewport" content="width=device-width"><title>Health.AI</title><body style="font-family:system-ui;background:#061719;color:#e9f7f2;display:grid;place-items:center;min-height:100vh;margin:0"><div style="max-width:420px;padding:24px;text-align:center"><h1 style="color:#2fe6a8">${ok ? "You're unsubscribed" : "That link didn't work"}</h1><p>${ok ? "You won't get weekly reports any more. You can turn them back on from Insights." : "Turn weekly reports off from the Insights page instead."}</p><a style="color:#2fe6a8" href="/dashboard/insights">Open Health.AI</a></div>`,
  { status: ok ? 200 : 400, headers: { "Content-Type": "text/html; charset=utf-8" } },
);

export async function GET(req: NextRequest) { return page(await unsubscribe(req)); }
/** One-click unsubscribe (RFC 8058) from mail apps. */
export async function POST(req: NextRequest) { return (await unsubscribe(req)) ? new NextResponse(null, { status: 200 }) : new NextResponse(null, { status: 400 }); }
