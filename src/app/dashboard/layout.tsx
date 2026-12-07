import { redirect } from "next/navigation";
import { getProfile } from "@/lib/dal";
import { AppNav } from "@/components/dashboard/app-nav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, user } = await getProfile();
  if (!profile?.onboarded_at) redirect("/onboarding");
  return (
    <div className="app">
      <AppNav name={profile.display_name || user.email || "You"} />
      <main className="app-main">{children}</main>
    </div>
  );
}
