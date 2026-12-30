import Link from "next/link";

export default function NotFound() {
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
        <p className="kicker">Missing page</p>
        <h1>This score is not on the desk.</h1>
        <p className="lede">
          The link may be old, or the score belongs to another browser session.
        </p>
        <p className="start-row">
          <Link href="/" className="start-link">
            Back to the opening staff
          </Link>
        </p>
      </div>
    </main>
  );
}
