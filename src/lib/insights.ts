/** Rule-based weekly insights. Pure functions, so they are easy to test and need no AI key. */
export type DayStat = { day: string; kcal: number; protein: number; carbs: number; fat: number; entries: number; water: number };
export type Insight = { tone: "good" | "watch" | "info"; title: string; body: string };
export type Targets = { kcal: number; protein: number; carbs: number; fat: number; water: number; goal: "lose" | "maintain" | "gain" };

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const r = (n: number) => Math.round(n).toLocaleString("en-US");

export function summarize(days: DayStat[]) {
  const logged = days.filter((d) => d.entries > 0);
  return {
    loggedDays: logged.length,
    kcal: avg(logged.map((d) => d.kcal)),
    protein: avg(logged.map((d) => d.protein)),
    carbs: avg(logged.map((d) => d.carbs)),
    fat: avg(logged.map((d) => d.fat)),
    water: avg(days.filter((d) => d.water > 0).map((d) => d.water)),
    waterDays: days.filter((d) => d.water > 0).length,
  };
}

/** Current streak of days with any food logged, counting back from the last day (today may still be empty). */
export function streak(days: DayStat[]) {
  let n = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].entries > 0) n++;
    else if (i === days.length - 1) continue;
    else break;
  }
  return n;
}

export function insights(days: DayStat[], t: Targets, weightChange: number | null, unit: string): Insight[] {
  const s = summarize(days);
  const out: Insight[] = [];
  if (s.loggedDays === 0) {
    return [{ tone: "info", title: "Log a few days to unlock insights", body: "Add your meals for two or three days and this page will show patterns in your calories, protein and water." }];
  }
  if (s.loggedDays < 4) out.push({ tone: "info", title: `${s.loggedDays} of 7 days logged`, body: "Insights get sharper with more days. Logging most days this week gives a reliable picture." });
  else out.push({ tone: "good", title: `${s.loggedDays} of 7 days logged`, body: "Consistent logging is the habit that matters most. Keep it going." });

  const diff = s.kcal - t.kcal;
  const pct = diff / t.kcal;
  if (Math.abs(pct) <= 0.08) out.push({ tone: "good", title: "Calories right on target", body: `You averaged ${r(s.kcal)} kcal on logged days, within 8% of your ${r(t.kcal)} kcal target.` });
  else if (diff > 0) out.push({ tone: t.goal === "gain" ? "info" : "watch", title: `About ${r(diff)} kcal over target`, body: `Your average was ${r(s.kcal)} kcal against ${r(t.kcal)}. ${t.goal === "lose" ? "Trimming a snack or a sugary drink a day closes most of that gap." : "Fine for building muscle, if your weight trend matches."}` });
  else out.push({ tone: t.goal === "lose" ? "info" : "watch", title: `About ${r(-diff)} kcal under target`, body: `Your average was ${r(s.kcal)} kcal against ${r(t.kcal)}. ${t.goal === "lose" ? "A deficit this deep can be hard to keep; make sure you aren't skipping logs." : "You may not be eating enough to support your goal."}` });

  const pr = s.protein / t.protein;
  if (pr >= 0.9) out.push({ tone: "good", title: "Protein is strong", body: `You averaged ${r(s.protein)} g a day, ${Math.round(pr * 100)}% of your ${r(t.protein)} g target.` });
  else out.push({ tone: "watch", title: `Protein is ${r(t.protein - s.protein)} g short`, body: `You averaged ${r(s.protein)} g against ${r(t.protein)} g. Eggs, paneer, dal, curd, chicken or a whey shake are easy ways to add it.` });

  if (s.waterDays === 0) out.push({ tone: "info", title: "No water logged yet", body: "Tap the glasses on Today each time you drink to see your hydration here." });
  else if (s.water >= t.water * 0.9) out.push({ tone: "good", title: "Well hydrated", body: `You averaged ${r(s.water)} ml on days you tracked water.` });
  else out.push({ tone: "watch", title: "Drink a little more water", body: `You averaged ${r(s.water)} ml against ${r(t.water)} ml. A glass with each meal usually closes the gap.` });

  const best = [...days].filter((d) => d.entries > 0).sort((a, b) => Math.abs(a.kcal - t.kcal) - Math.abs(b.kcal - t.kcal))[0];
  if (best && s.loggedDays >= 3) out.push({ tone: "info", title: "Closest day to target", body: `${new Date(best.day + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })}, at ${r(best.kcal)} kcal.` });

  if (weightChange !== null) {
    const dir = weightChange < -0.05 ? "down" : weightChange > 0.05 ? "up" : "flat";
    const fits = (dir === "down" && t.goal === "lose") || (dir === "up" && t.goal === "gain") || (dir === "flat" && t.goal === "maintain");
    out.push({ tone: fits ? "good" : "info", title: dir === "flat" ? "Weight is steady" : `Weight ${dir} ${Math.abs(weightChange).toFixed(1)} ${unit}`, body: fits ? "That matches your goal." : "Day-to-day weight swings with water and salt; watch the trend over a few weeks." });
  }
  return out;
}

/** Links mood/energy check-ins to eating, once there are enough of them. */
export function moodInsight(moods: { logged_on: string; mood: number; energy: number }[], days: Map<string, { kcal: number; protein: number; entries: number }>): Insight[] {
  if (moods.length < 5) return moods.length ? [{ tone: "info", title: `${moods.length} mood check-in${moods.length > 1 ? "s" : ""} this month`, body: "After five check-ins, this page will show how your energy lines up with what you eat." }] : [];
  const avgMood = avg(moods.map((m) => m.mood));
  const avgEnergy = avg(moods.map((m) => m.energy));
  const out: Insight[] = [{ tone: avgMood >= 3.5 ? "good" : "info", title: `Mood averaged ${avgMood.toFixed(1)} of 5`, body: `Energy averaged ${avgEnergy.toFixed(1)} of 5 across ${moods.length} check-ins in the last 30 days.` }];
  const paired = moods.map((m) => ({ e: m.energy, d: days.get(m.logged_on) })).filter((x) => x.d && x.d.entries > 0) as { e: number; d: { kcal: number; protein: number } }[];
  const high = paired.filter((x) => x.e >= 4);
  const low = paired.filter((x) => x.e <= 2);
  if (high.length >= 2 && low.length >= 2) {
    const ph = avg(high.map((x) => x.d.protein));
    const pl = avg(low.map((x) => x.d.protein));
    if (Math.abs(ph - pl) >= 10) out.push({ tone: "info", title: ph > pl ? "More protein, more energy" : "Energy isn't tracking protein", body: `On high-energy days you averaged ${r(ph)} g protein, versus ${r(pl)} g on low-energy days.` });
  }
  return out;
}
