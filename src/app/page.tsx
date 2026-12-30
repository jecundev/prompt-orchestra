import Link from "next/link";
import { EXAMPLES } from "@/lib/score/examples";

export default function HomePage() {
  return (
    <main className="landing">
      <p className="muted">A toy studio, not a product</p>
      <h1>Prompt Orchestra</h1>
      <p className="lede">
        I wanted a place to wire a few language-model steps, run them, and see
        what each card actually received. Open a score, move the wires, and
        listen to the run.
      </p>
      <p className="start-row">
        <Link href="/studio" className="start-link">
          Start from a blank staff
        </Link>
      </p>
      <div className="example-grid">
        {EXAMPLES.map((example) => (
          <Link
            key={example.slug}
            className="example-card"
            href={`/studio?example=${example.slug}`}
          >
            <h2>{example.score.title}</h2>
            <p>{example.blurb}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
