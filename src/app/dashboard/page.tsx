import type { Metadata } from "next";
import { getCurrentGoal, getProfile } from "@/lib/dal";
import { getActivity, getDay, getMood } from "@/lib/logs";
import { googleHealthConfigured } from "@/lib/wearables/google";
import { getProgress } from "@/lib/activity";
import { getToday } from "@/lib/today";
import { Today } from "@/components/dashboard/today";
import { FALLBACK_GOAL } from "@/lib/nutrition";

export const metadata: Metadata = { title: "Today" };

export default async function DashboardPage() {
  const { today } = await getToday();
  const [{ profile }, g, day, mood] = await Promise.all([getProfile(), getCurrentGoal(), getDay(today), getMood(today)]);
  const activity = await getActivity(today);
  const goal = g ?? FALLBACK_GOAL;
  const progress = await getProgress(today, goal);
  const first = (profile?.display_name ?? "").split(" ")[0];
  return (
    <Today
      key={today}
      name={first}
      goal={goal}
      units={profile?.units ?? "metric"}
      today={today}
      ready={day.ready}
      foods={day.foods}
      totals={day.totals}
      waterMl={day.waterMl}
      weight={day.weight}
      prevWeight={day.prevWeight}
      mood={mood.mood}
      progress={progress}
      heightCm={Number(profile?.height_cm) || 170}
      activity={{ ...activity, available: googleHealthConfigured() }}
    />
  );
}
