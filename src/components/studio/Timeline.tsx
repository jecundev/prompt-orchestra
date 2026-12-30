"use client";

import type { RunEvent } from "@/lib/engine/run";

type Line = {
  measureId: string;
  status: string;
  input?: string;
  output?: string;
  latencyMs?: number;
  tokens: string;
};

export function Timeline({
  events,
  error,
}: {
  events: RunEvent[];
  error: string | null;
}) {
  const lines = fold(events);

  return (
    <section className="timeline">
      <h2>Run</h2>
      {error ? <p className="banner">{error}</p> : null}
      {lines.length === 0 && !error ? (
        <p className="muted">Nothing has played yet. Run the score when the wires look right.</p>
      ) : null}
      <ol>
        {lines.map((line) => (
          <li key={line.measureId} data-status={line.status}>
            <header>
              <strong>{line.measureId}</strong>
              <span>
                {line.status}
                {line.latencyMs !== undefined ? ` · ${line.latencyMs} ms` : ""}
              </span>
            </header>
            {line.input ? <pre>{line.input}</pre> : null}
            {line.tokens || line.output ? (
              <pre>{line.output || line.tokens}</pre>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function fold(events: RunEvent[]): Line[] {
  const lines = new Map<string, Line>();
  for (const event of events) {
    if (event.type === "node_started") {
      lines.set(event.measureId, {
        measureId: event.measureId,
        status: "playing",
        input: event.input,
        tokens: "",
      });
    }
    if (event.type === "token") {
      const line = lines.get(event.measureId);
      if (line) line.tokens += event.text;
    }
    if (event.type === "node_finished") {
      const line = lines.get(event.measureId);
      if (line) {
        line.status = "done";
        line.output = event.output;
        line.latencyMs = event.latencyMs;
      }
    }
    if (event.type === "node_skipped") {
      lines.set(event.measureId, {
        measureId: event.measureId,
        status: "skipped",
        tokens: "",
      });
    }
  }
  return [...lines.values()];
}
