"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { allow, RULES } from "@/lib/rate-limit";

export type DeleteState = { error?: string };

/** Permanently deletes the signed-in account and, through cascades, all of its data. */
export async function deleteAccount(_: DeleteState, form: FormData): Promise<DeleteState> {
  if (String(form.get("confirm") ?? "").trim() !== "DELETE") return { error: "Type DELETE in capital letters to confirm." };
  const { supabase, user } = await requireUser();
  if (!(await allow(supabase, RULES.deleteAccount, { userId: user.id }))) return { error: "Too many attempts. Try again later." };
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("[account] delete failed", error.code, error.message);
    if (error.code === "PGRST202" || error.code === "42883")
      return { error: "Account deletion isn't set up yet. Run supabase/migrations/0003_safety.sql in the Supabase SQL Editor." };
    return { error: "We couldn't delete your account. Please try again." };
  }
  await supabase.auth.signOut().catch(() => {});
  redirect("/?deleted=1");
}
