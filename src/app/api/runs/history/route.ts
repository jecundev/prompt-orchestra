import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { runs } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";

export async function GET() {
  const sessionId = await requireSession();
  const rows = await db()
    .select({
      id: runs.id,
      status: runs.status,
      error: runs.error,
      startedAt: runs.startedAt,
      finishedAt: runs.finishedAt,
    })
    .from(runs)
    .where(eq(runs.sessionId, sessionId))
    .orderBy(desc(runs.startedAt))
    .limit(12);
  return Response.json({ runs: rows });
}
