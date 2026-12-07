import { isSupabaseConfigured } from "@/lib/supabase/env";

export function SetupNotice() {
  if (isSupabaseConfigured) return null;
  return <p className="notice">Developer note: Supabase keys aren&apos;t set, so sign-in is switched off. See the README to connect it.</p>;
}
