import { eq } from "drizzle-orm";
import { db } from "./db/client";
import { rateLimits } from "./db/schema";

const WINDOW_MS = 60 * 60 * 1000;

export async function takeRunSlot(key: string, limit: number): Promise<boolean> {
  const now = new Date();
  const rows = await db()
    .select()
    .from(rateLimits)
    .where(eq(rateLimits.key, key))
    .limit(1);
  const row = rows[0];

  if (!row || now.getTime() - row.windowStart.getTime() > WINDOW_MS) {
    await db()
      .insert(rateLimits)
      .values({ key, windowStart: now, count: 1 })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: { windowStart: now, count: 1 },
      });
    return true;
  }

  if (row.count >= limit) return false;

  await db()
    .update(rateLimits)
    .set({ count: row.count + 1 })
    .where(eq(rateLimits.key, key));
  return true;
}
