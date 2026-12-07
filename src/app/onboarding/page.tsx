import type { Metadata } from "next";
import { getProfile } from "@/lib/dal";
import { Wizard } from "@/components/onboarding/wizard";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Set up your targets" };

export default async function OnboardingPage() {
  const { profile, user } = await getProfile();
  const name = profile?.display_name || (user.user_metadata?.full_name as string | undefined) || "";
  return (
    <main className="onb">
      <div className="auth-top"><Logo /></div>
      <Wizard initialName={name.split(" ")[0] ?? ""} initialUnits={profile?.units ?? "metric"} />
    </main>
  );
}
