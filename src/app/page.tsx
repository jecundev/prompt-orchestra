import Link from "next/link";
import { EXAMPLES } from "@/lib/score/examples";

export default function HomePage() {
  return (
    <main className="landing">
      <div className="print-sheet">
        <div className="ink-bar" aria-hidden="true">
          <span className="ink-bone" />
          <span className="ink-lamp" />
          <span className="ink-vermilion" />
          <span className="ink-pine" />
          <span className="ink-saffron" />
        </div>
        <p className="kicker">A toy studio, not a product</p>
        <h1>Prompt Orchestra</h1>
        <p className="lede">
          I wanted a place to wire a few language-model steps, run them, and see
          what each card actually received. Open a score, move the wires, and
          listen to the run.
        </p>
        <svg
          className="staff-art"
          viewBox="0 0 640 128"
          role="img"
          aria-label="A short score drawn on five staff lines"
        >
          <path d="M24 28h592M24 46h592M24 64h592M24 82h592M24 100h592" />
          <rect x="48" y="40" width="118" height="48" />
          <rect x="248" y="40" width="144" height="48" />
          <rect x="474" y="40" width="118" height="48" />
          <path className="staff-wire" d="M166 88c22 18 60 18 82 0M392 88c22 18 60 18 82 0" />
          <circle cx="86" cy="64" r="7" />
          <circle cx="320" cy="46" r="7" />
          <circle cx="532" cy="82" r="7" />
        </svg>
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
      </div>
    </main>
  );
}
