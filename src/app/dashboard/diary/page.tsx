import type { Metadata } from "next";
import { getCurrentGoal } from "@/lib/dal";
import { getDay } from "@/lib/logs";
import { getToday } from "@/lib/today";
import { addDays, daysBetween, labelDay, validDay } from "@/lib/day";
import { FALLBACK_GOAL } from "@/lib/nutrition";
import { Diary } from "@/components/dashboard/diary";

export const metadata: Metadata = { title: "Diary" };

export default async function DiaryPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { today } = await getToday();
  const { date } = await searchParams;
  let day = validDay(date, today);
  if (daysBetween(today, day) > 0 || daysBetween(day, today) > 365) day = today;
  const [goal, data] = await Promise.all([getCurrentGoal(), getDay(day)]);
  return (
    <Diary
      key={day}
      day={day}
      today={today}
      label={labelDay(day, today)}
      prev={addDays(day, -1)}
      next={day < today ? addDays(day, 1) : null}
      foods={data.foods}
      totals={data.totals}
      goal={goal ?? FALLBACK_GOAL}
      ready={data.ready}
    />
  );
}
