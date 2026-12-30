import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scores } from "@/lib/db/schema";
import { parseScore } from "@/lib/score/validate";
import { requireSession } from "@/lib/session";

export async function GET() {
  const sessionId = await requireSession();
  const rows = await db()
    .select({
      id: scores.id,
      title: scores.title,
      updatedAt: scores.updatedAt,
      shareSlug: scores.shareSlug,
    })
    .from(scores)
    .where(eq(scores.sessionId, sessionId))
    .orderBy(desc(scores.updatedAt));
  return Response.json({ scores: rows });
}

export async function POST(request: Request) {
  const sessionId = await requireSession();
  const body = await request.json();
  const parsed = parseScore(body.document);
  if (!parsed.score) {
    return Response.json({ issues: parsed.issues }, { status: 400 });
  }

  const id = crypto.randomUUID();
  await db().insert(scores).values({
    id,
    sessionId,
    title: parsed.score.title,
    document: parsed.score,
  });
  return Response.json({ id });
}
