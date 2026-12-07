import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { allow, RULES } from "@/lib/rate-limit";

export const LIMITS = { photo: 25, coach: 60, plan: 6 } as const;

/** Signed-in user plus a daily AI quota check. Returns an error message when blocked. */
export async function aiUser(kind: keyof typeof LIMITS) {
  if (!isSupabaseConfigured) return { error: "Not configured.", status: 503 } as const;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: "Sign in first.", status: 401 } as const;
  if (!(await allow(supabase, RULES.ai, { userId: data.user.id }))) return { error: "Slow down a little. Try again in a minute.", status: 429 } as const;
  const { data: ok, error } = await supabase.rpc("use_ai", { p_kind: kind, p_limit: LIMITS[kind] });
  if (error) return { error: error.code === "PGRST202" || error.code === "42883" ? "AI features need supabase/migrations/0006_ai.sql. Run it in the Supabase SQL Editor." : "Couldn't check your AI quota.", status: 503 } as const;
  if (!ok) return { error: `You've reached today's limit of ${LIMITS[kind]} for this feature. It resets tomorrow.`, status: 429 } as const;
  return { supabase, user: data.user } as const;
}
