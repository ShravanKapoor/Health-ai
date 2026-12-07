import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const secret = () => process.env.CRON_SECRET ?? "";
export const unsubToken = (userId: string) => createHmac("sha256", secret()).update(`unsub:${userId}`).digest("base64url");
export function checkUnsub(userId: string, token: string) {
  if (!secret()) return false;
  const a = Buffer.from(unsubToken(userId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
