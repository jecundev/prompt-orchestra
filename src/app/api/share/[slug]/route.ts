import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { scores } from "@/lib/db/schema";

type Params = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { slug } = await params;
  const rows = await db()
    .select({
      title: scores.title,
      document: scores.document,
    })
    .from(scores)
    .where(eq(scores.shareSlug, slug))
    .limit(1);
  if (!rows[0]) {
    return Response.json({ error: "That share link is gone." }, { status: 404 });
  }
  return Response.json({ score: rows[0] });
}
