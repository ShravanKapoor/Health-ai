import { notFound } from "next/navigation";
import { Wizard } from "@/components/onboarding/wizard";
import { Logo } from "@/components/logo";

/** Dev-only preview of onboarding with no login. Hidden in production. */
export default function PreviewOnboarding() {
  if (process.env.NODE_ENV !== "development") notFound();
  return (
    <main className="onb">
      <div className="auth-top"><Logo /></div>
      <p className="notice">Preview mode: nothing is saved.</p>
      <Wizard initialName="Shravan" initialUnits="metric" />
    </main>
  );
}
