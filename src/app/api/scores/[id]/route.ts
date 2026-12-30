import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scores } from "@/lib/db/schema";
import { parseScore } from "@/lib/score/validate";
import { requireSession } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const sessionId = await requireSession();
  const { id } = await params;
  const rows = await db()
    .select()
    .from(scores)
    .where(and(eq(scores.id, id), eq(scores.sessionId, sessionId)))
    .limit(1);
  if (!rows[0]) return Response.json({ error: "No score here." }, { status: 404 });
  return Response.json({ score: rows[0] });
}

export async function PUT(request: Request, { params }: Params) {
  const sessionId = await requireSession();
  const { id } = await params;
  const body = await request.json();
  const parsed = parseScore(body.document);
  if (!parsed.score) {
    return Response.json({ issues: parsed.issues }, { status: 400 });
  }

  const updated = await db()
    .update(scores)
    .set({
      title: parsed.score.title,
      document: parsed.score,
      updatedAt: new Date(),
    })
    .where(and(eq(scores.id, id), eq(scores.sessionId, sessionId)))
    .returning({ id: scores.id });

  if (!updated[0]) {
    return Response.json({ error: "No score here." }, { status: 404 });
  }
  return Response.json({ id });
}
