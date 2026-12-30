import { describe, expect, it } from "vitest";
import type { LlmClient } from "../llm/client";
import { EXAMPLES } from "../score/examples";
import { runScore, type RunEvent } from "./run";

const fakeLlm: LlmClient = {
  async stream(request) {
    const text = request.prompt.toLowerCase().includes("json")
      ? JSON.stringify({ title: "Night market", tags: ["draft"], summary: "ok" })
      : `echo:${request.prompt.slice(0, 40)}`;
    request.onToken(text);
    return text;
  },
};

async function collect(score = EXAMPLES[0].score) {
  const events: RunEvent[] = [];
  for await (const event of runScore(score, {
    llm: fakeLlm,
    defaultModel: "fake",
  })) {
    events.push(event);
  }
  return events;
}

describe("runScore", () => {
  it("plays the critique loop and records the output", async () => {
    const events = await collect(EXAMPLES[0].score);
    expect(events[0]?.type).toBe("run_started");
    expect(events.at(-1)?.type).toBe("run_finished");
    const finished = events.filter((event) => event.type === "node_finished");
    expect(finished.length).toBe(EXAMPLES[0].score.measures.length);
    const done = events.at(-1);
    if (done?.type !== "run_finished") throw new Error("missing finish");
    expect(done.outputs.out).toMatch(/^echo:/);
  });

  it("extracts a JSON path", async () => {
    const events = await collect(EXAMPLES[1].score);
    const done = events.at(-1);
    if (done?.type !== "run_finished") throw new Error("missing finish");
    expect(done.outputs.out).toBe("Night market");
  });

  it("skips the unused branch", async () => {
    const events = await collect(EXAMPLES[2].score);
    const skipped = events
      .filter((event) => event.type === "node_skipped")
      .map((event) => event.measureId);
    expect(skipped).toContain("other-prompt");
    expect(skipped).toContain("other-model");
    const done = events.at(-1);
    if (done?.type !== "run_finished") throw new Error("missing finish");
    expect(done.outputs.out).toMatch(/^echo:/);
  });

  it("fails a looping score before any model call", async () => {
    const events = await collect({
      title: "Loop",
      measures: [
        {
          id: "a",
          kind: "prompt",
          position: { x: 0, y: 0 },
          data: { template: "{{input}}" },
        },
        {
          id: "b",
          kind: "prompt",
          position: { x: 10, y: 0 },
          data: { template: "{{input}}" },
        },
      ],
      wires: [
        {
          id: "w1",
          source: "a",
          target: "b",
          sourceHandle: "out",
          targetHandle: "in",
        },
        {
          id: "w2",
          source: "b",
          target: "a",
          sourceHandle: "out",
          targetHandle: "in",
        },
      ],
    });
    expect(events).toEqual([
      { type: "run_failed", error: "This wire is looping." },
    ]);
  });
});
