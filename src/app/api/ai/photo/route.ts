import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { AiError, generate, parseJson } from "@/lib/ai/gemini";
import { aiUser } from "@/lib/ai/guard";

export const maxDuration = 60;

const body = z.object({ image: z.string().max(2_000_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/), hint: z.string().max(200).optional() });
const item = z.object({ name: z.string().min(1).max(120), portion: z.string().max(60), grams: z.number().min(0).max(3000), kcal: z.number().min(0).max(5000), protein: z.number().min(0).max(500), carbs: z.number().min(0).max(800), fat: z.number().min(0).max(500), confidence: z.enum(["high", "medium", "low"]) });

const SCHEMA = {
  type: "object",
  properties: {
    is_food: { type: "boolean" },
    items: { type: "array", items: { type: "object", properties: {
      name: { type: "string" }, portion: { type: "string" }, grams: { type: "number" }, kcal: { type: "number" },
      protein: { type: "number" }, carbs: { type: "number" }, fat: { type: "number" }, confidence: { type: "string", enum: ["high", "medium", "low"] },
    }, required: ["name", "portion", "grams", "kcal", "protein", "carbs", "fat", "confidence"] } },
  },
  required: ["is_food", "items"],
};

const SYSTEM = `You are a nutrition estimator for a calorie tracking app used widely in India.
Look at the meal photo and list each distinct food or drink you can see, with a realistic portion estimate.
Use common Indian and international dish names (e.g. "Dal tadka", "Roti", "Jeera rice", "Paneer butter masala").
Estimate grams for the visible portion and the calories and macros for THAT portion, using standard nutrition references.
Account for visible oil, ghee, butter and gravies. If something is unclear, give your best estimate and mark confidence low.
If the image is not food, set is_food to false and return no items. Never include anything except food and drink.`;

/** Meal photo -> estimated foods and macros (Gemini, free tier). The photo is not stored. */
export async function POST(req: NextRequest) {
  const u = await aiUser("photo");
  if ("error" in u) return NextResponse.json({ error: u.error }, { status: u.status });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Send a JPEG, PNG or WebP photo under about 1.5 MB." }, { status: 400 });
  const [, mime, data] = p.data.image.match(/^data:(image\/\w+);base64,(.+)$/)!;
  try {
    const text = await generate({
      system: SYSTEM,
      json: SCHEMA,
      temperature: 0.2,
      turns: [{ role: "user", parts: [{ inline_data: { mime_type: mime, data } }, { text: p.data.hint ? `Note from the person: ${p.data.hint}` : "Estimate this meal." }] }],
    });
    const out = parseJson<{ is_food: boolean; items: unknown[] }>(text);
    const items = (out.items ?? []).map((x) => item.safeParse(x)).filter((r) => r.success).map((r) => r.data).slice(0, 12);
    if (!out.is_food || items.length === 0) return NextResponse.json({ error: "I couldn't spot any food in that photo. Try a clearer, closer shot." }, { status: 422 });
    return NextResponse.json({ items });
  } catch (e) {
    const err = e instanceof AiError ? e : new AiError("Couldn't read the AI's answer. Try again.");
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
}
