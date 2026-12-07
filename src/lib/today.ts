import "server-only";
import { cookies } from "next/headers";
import { todayIn } from "./day";

/** Today's date in the person's own time zone (sent by <TzSync/> as a cookie). */
export async function getToday() {
  const jar = await cookies();
  const tz = jar.get("tz")?.value;
  return { today: todayIn(tz ? decodeURIComponent(tz) : undefined), tz: tz ? decodeURIComponent(tz) : null };
}
