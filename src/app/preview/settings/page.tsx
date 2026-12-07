import { notFound } from "next/navigation";
import { AppNav } from "@/components/dashboard/app-nav";
import { SettingsView } from "@/components/settings/settings-view";

/** Dev-only preview of the settings page. Hidden in production. */
export default function PreviewSettings() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <div className="app">
      <AppNav name="Shravan" />
      <main className="app-main"><SettingsView email="you@example.com" joined="7 December 2026" /></main>
    </div>
  );
}
