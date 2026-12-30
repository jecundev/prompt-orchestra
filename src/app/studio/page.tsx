import { Suspense } from "react";
import { Studio } from "@/components/studio/Studio";
import { exampleBySlug } from "@/lib/score/examples";
import type { ScoreDocument } from "@/lib/score/types";

const BLANK: ScoreDocument = {
  title: "Untitled score",
  measures: [
    {
      id: "in",
      kind: "input",
      position: { x: 80, y: 140 },
      data: { text: "Write a two-line invitation to a Thursday workshop." },
    },
    {
      id: "out",
      kind: "output",
      position: { x: 420, y: 140 },
      data: { label: "Result" },
    },
  ],
  wires: [],
};

export default function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ example?: string }>;
}) {
  return (
    <Suspense fallback={<p className="landing">Opening the studio…</p>}>
      <StudioFromQuery searchParams={searchParams} />
    </Suspense>
  );
}

async function StudioFromQuery({
  searchParams,
}: {
  searchParams: Promise<{ example?: string }>;
}) {
  const { example } = await searchParams;
  const seeded = example ? exampleBySlug(example)?.score : undefined;
  return <Studio initial={seeded ?? BLANK} />;
}
