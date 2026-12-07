/** Which reminder (if any) to send a person this hour. Pure, so it is easy to test. */
export type ReminderState = { hour: number; meals: Set<string>; waterMl: number; waterTarget: number; weighedToday: boolean };
export type Prefs = { meals: boolean; water: boolean; weigh: boolean };
export type Reminder = { title: string; body: string; url: string; tag: string };

export function pickReminder(s: ReminderState, p: Prefs): Reminder | null {
  const meal = (m: string, label: string): Reminder | null =>
    s.meals.has(m) ? null : { title: `What did you have for ${label}?`, body: "Log it in a few seconds, by search, voice or barcode.", url: "/dashboard/diary", tag: `meal-${m}` };
  if (p.weigh && s.hour === 8 && !s.weighedToday) return { title: "Morning weigh-in", body: "Step on the scale before breakfast for the most reliable trend.", url: "/dashboard", tag: "weigh" };
  if (p.meals && s.hour === 10) return meal("breakfast", "breakfast");
  if (p.meals && s.hour === 14) return meal("lunch", "lunch");
  if (p.meals && s.hour === 21) return meal("dinner", "dinner");
  if (p.water && [11, 16, 19].includes(s.hour)) {
    const expected = s.waterTarget * ({ 11: 0.3, 16: 0.6, 19: 0.8 } as Record<number, number>)[s.hour];
    if (s.waterMl < expected) {
      const left = Math.max(0, s.waterTarget - s.waterMl);
      return { title: "Time for some water 💧", body: `You're at ${s.waterMl.toLocaleString("en-US")} ml today, ${left.toLocaleString("en-US")} ml to your target.`, url: "/dashboard", tag: "water" };
    }
  }
  return null;
}

export function localHour(tz: string, now = new Date()) {
  try {
    return Number(new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(now));
  } catch { return now.getUTCHours(); }
}
