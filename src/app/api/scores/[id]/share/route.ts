import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scores } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Params) {
  const sessionId = await requireSession();
  const { id } = await params;
  const rows = await db()
    .select()
    .from(scores)
    .where(and(eq(scores.id, id), eq(scores.sessionId, sessionId)))
    .limit(1);
  const row = rows[0];
  if (!row) return Response.json({ error: "No score here." }, { status: 404 });

  const slug = row.shareSlug ?? randomBytes(9).toString("base64url");
  if (!row.shareSlug) {
    await db().update(scores).set({ shareSlug: slug }).where(eq(scores.id, id));
  }
  return Response.json({ slug });
}
