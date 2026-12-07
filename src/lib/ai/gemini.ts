import "server-only";

/** Minimal Gemini REST client (free tier key from Google AI Studio). Server only. */
const MODELS = [process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-3.5-flash-lite"].filter(Boolean) as string[];

export const aiConfigured = () => Boolean(process.env.GEMINI_API_KEY);

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
export type Turn = { role: "user" | "model"; parts: Part[] };

/** Gemini's schema format wants upper-case type names. */
function toGeminiSchema(s: unknown): unknown {
  if (Array.isArray(s)) return s.map(toGeminiSchema);
  if (s && typeof s === "object") {
    return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, k === "type" && typeof v === "string" ? v.toUpperCase() : toGeminiSchema(v)]));
  }
  return s;
}

export class AiError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

export async function generate(opts: { system: string; turns: Turn[]; json?: object; maxTokens?: number; temperature?: number }): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiError("AI isn't set up yet. Add GEMINI_API_KEY in Vercel.", 503);
  let last: unknown;
  for (const model of MODELS) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: opts.system }] },
        contents: opts.turns,
        generationConfig: {
          temperature: opts.temperature ?? 0.4,
          maxOutputTokens: opts.maxTokens ?? 2048,
          ...(opts.json ? { responseMimeType: "application/json", responseSchema: toGeminiSchema(opts.json) } : {}),
        },
        safetySettings: [{ category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" }],
      }),
      signal: AbortSignal.timeout(40000),
    }).catch((e) => { last = e; return null; });
    if (!res) continue;
    if (res.status === 404 || res.status === 400) { last = await res.text(); continue; } // model not available: try the next
    if (res.status === 429) throw new AiError("The free AI quota is used up for now. Try again in a minute.", 429);
    if (!res.ok) { last = await res.text(); continue; }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    if (!text) throw new AiError(data?.promptFeedback?.blockReason ? "The AI declined that request." : "The AI returned nothing. Try again.");
    return text;
  }
  console.error("[gemini] all models failed", String(last).slice(0, 300));
  throw new AiError("The AI service didn't answer. Try again shortly.");
}

export function parseJson<T>(text: string): T {
  const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  return JSON.parse(cleaned) as T;
}
