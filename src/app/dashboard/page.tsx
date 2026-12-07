import type { Metadata } from "next";
import { getCurrentGoal, getProfile } from "@/lib/dal";
import { getDay } from "@/lib/logs";
import { getToday } from "@/lib/today";
import { Today } from "@/components/dashboard/today";
import { FALLBACK_GOAL } from "@/lib/nutrition";

export const metadata: Metadata = { title: "Today" };

export default async function DashboardPage() {
  const { today } = await getToday();
  const [{ profile }, goal, day] = await Promise.all([getProfile(), getCurrentGoal(), getDay(today)]);
  const first = (profile?.display_name ?? "").split(" ")[0];
  return (
    <Today
      key={today}
      name={first}
      goal={goal ?? FALLBACK_GOAL}
      units={profile?.units ?? "metric"}
      today={today}
      ready={day.ready}
      foods={day.foods}
      totals={day.totals}
      waterMl={day.waterMl}
      weight={day.weight}
      prevWeight={day.prevWeight}
    />
  );
}
