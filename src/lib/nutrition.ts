import { z } from "zod";

export const ACTIVITY = {
  sedentary: { factor: 1.2, label: "Mostly sitting", hint: "Desk job, little exercise" },
  light: { factor: 1.375, label: "Lightly active", hint: "Walks or exercise 1 to 3 days a week" },
  moderate: { factor: 1.55, label: "Moderately active", hint: "Exercise 3 to 5 days a week" },
  active: { factor: 1.725, label: "Very active", hint: "Hard exercise 6 to 7 days a week" },
  athlete: { factor: 1.9, label: "Athlete", hint: "Physical job or training twice a day" },
} as const;

export const GOALS = {
  lose: { label: "Lose weight", hint: "About 0.5 kg a week", delta: -500, proteinPerKg: 2.0 },
  maintain: { label: "Stay where I am", hint: "Keep weight steady", delta: 0, proteinPerKg: 1.6 },
  gain: { label: "Build muscle", hint: "Slow, lean gain", delta: 300, proteinPerKg: 1.8 },
} as const;

export type Activity = keyof typeof ACTIVITY;
export type Goal = keyof typeof GOALS;
export type Sex = "male" | "female" | "other";

export const onboardingSchema = z.object({
  displayName: z.string().trim().min(1, "Tell us what to call you").max(60),
  sex: z.enum(["male", "female", "other"]),
  age: z.coerce.number().int().min(16, "You need to be at least 16").max(100),
  heightCm: z.coerce.number().min(120, "Check your height").max(230, "Check your height"),
  weightKg: z.coerce.number().min(35, "Check your weight").max(300, "Check your weight"),
  activity: z.enum(Object.keys(ACTIVITY) as [Activity, ...Activity[]]),
  goal: z.enum(Object.keys(GOALS) as [Goal, ...Goal[]]),
  units: z.enum(["metric", "imperial"]),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

/** Basal metabolic rate, Mifflin-St Jeor equation. "other" uses the midpoint of the two constants. */
export function bmr({ sex, age, heightCm, weightKg }: { sex: Sex; age: number; heightCm: number; weightKg: number }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const k = sex === "male" ? 5 : sex === "female" ? -161 : -78;
  return base + k;
}

export function targets(input: Pick<OnboardingInput, "sex" | "age" | "heightCm" | "weightKg" | "activity" | "goal">) {
  const tdee = bmr(input) * ACTIVITY[input.activity].factor;
  const floor = input.sex === "male" ? 1500 : 1200; // never suggest less than this without a clinician
  const kcal = roundTo(Math.max(floor, tdee + GOALS[input.goal].delta), 10);
  const protein = Math.round(input.weightKg * GOALS[input.goal].proteinPerKg);
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  const waterMl = roundTo(input.weightKg * 35, 50);
  return { tdee: Math.round(tdee), kcal, protein, carbs, fat, waterMl };
}

export const kgToLb = (kg: number) => kg * 2.2046226218;
export const lbToKg = (lb: number) => lb / 2.2046226218;
export const cmToFtIn = (cm: number) => {
  const inches = cm / 2.54;
  let ft = Math.floor(inches / 12);
  let inch = Math.round(inches - ft * 12);
  if (inch === 12) { ft += 1; inch = 0; }
  return { ft, inch };
};
export const ftInToCm = (ft: number, inch: number) => (ft * 12 + inch) * 2.54;

function roundTo(n: number, step: number) {
  return Math.round(n / step) * step;
}

/** Used only if a goal row is somehow missing. */
export const FALLBACK_GOAL = { goal: "maintain" as const, kcal_target: 2000, protein_g: 120, carbs_g: 230, fat_g: 65, water_ml: 2000, start_weight_kg: 70 };
