import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Guards against a new table shipping without row-level security or without
// cascading from auth.users (which account deletion relies on).
const dir = join(process.cwd(), "supabase", "migrations");
const sql = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().map((f) => readFileSync(join(dir, f), "utf8")).join("\n").toLowerCase();
const tables = [...sql.matchAll(/create table if not exists public\.(\w+)\s*\(([\s\S]*?)\n\);/g)].map((m) => ({ name: m[1], body: m[2] }));

describe("database migrations", () => {
  it("finds the tables", () => {
    expect(tables.map((t) => t.name)).toContain("profiles");
  });
  it.each(tables.map((t) => [t.name, t] as const))("%s has row-level security turned on", (name) => {
    const direct = sql.includes(`alter table public.${name} enable row level security`);
    const looped = new RegExp(`array\\[[^\\]]*'${name}'[^\\]]*\\][\\s\\S]{0,400}?enable row level security`).test(sql);
    expect(direct || looped).toBe(true);
  });
  it.each(tables.filter((t) => t.body.includes("references auth.users")).map((t) => [t.name, t] as const))("%s is removed with its user", (_, t) => {
    for (const line of t.body.split("\n").filter((l) => l.includes("references auth.users"))) expect(line).toContain("on delete cascade");
  });
});
