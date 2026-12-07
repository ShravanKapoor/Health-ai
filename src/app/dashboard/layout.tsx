import { redirect } from "next/navigation";
import { getProfile } from "@/lib/dal";
import { AppNav } from "@/components/dashboard/app-nav";
import { TzSync } from "@/components/tz-sync";
import { Pwa } from "@/components/pwa";
import { Coach } from "@/components/dashboard/coach";
import { getToday } from "@/lib/today";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, user } = await getProfile();
  if (!profile?.onboarded_at) redirect("/onboarding");
  const { tz } = await getToday();
  return (
    <div className="app">
      <AppNav name={profile.display_name || user.email || "You"} />
      <TzSync current={tz} />
      <Pwa />
      <Coach />
      <main className="app-main">{children}</main>
    </div>
  );
}
