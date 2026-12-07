import type { Metadata } from "next";
import { getProfile } from "@/lib/dal";
import { SettingsView } from "@/components/settings/settings-view";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { user } = await getProfile();
  const joined = user.created_at ? new Date(user.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;
  return <SettingsView email={user.email ?? ""} joined={joined} />;
}
