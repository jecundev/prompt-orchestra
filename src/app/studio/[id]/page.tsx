import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Studio } from "@/components/studio/Studio";
import { db } from "@/lib/db/client";
import { scores } from "@/lib/db/schema";
import { requireSession } from "@/lib/session";

export default function SavedStudioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="landing">Opening the score…</p>}>
      <SavedScore params={params} />
    </Suspense>
  );
}

async function SavedScore({ params }: { params: Promise<{ id: string }> }) {
  const sessionId = await requireSession();
  const { id } = await params;
  const rows = await db()
    .select()
    .from(scores)
    .where(eq(scores.id, id))
    .limit(1);
  const row = rows[0];
  if (!row || row.sessionId !== sessionId) notFound();
  return <Studio initial={row.document} scoreId={row.id} />;
}
