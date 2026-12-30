import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Studio } from "@/components/studio/Studio";
import { db } from "@/lib/db/client";
import { scores } from "@/lib/db/schema";

export default function SharedScorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<p className="landing">Opening the shared score…</p>}>
      <SharedScore params={params} />
    </Suspense>
  );
}

async function SharedScore({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rows = await db()
    .select()
    .from(scores)
    .where(eq(scores.shareSlug, slug))
    .limit(1);
  const row = rows[0];
  if (!row) notFound();
  return <Studio initial={row.document} readOnly />;
}
