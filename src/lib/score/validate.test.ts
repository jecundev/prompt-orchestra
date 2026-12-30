import { describe, expect, it } from "vitest";
import { EXAMPLES } from "./examples";
import { hasCycle, parseScore } from "./validate";
import type { ScoreDocument } from "./types";

describe("parseScore", () => {
  it("accepts the three seeded scores", () => {
    for (const example of EXAMPLES) {
      const result = parseScore(example.score);
      expect(result.issues).toEqual([]);
      expect(result.score?.title).toBe(example.score.title);
    }
  });

  it("rejects a looping wire", () => {
    const score: ScoreDocument = {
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
    };
    expect(hasCycle(score.measures, score.wires)).toBe(true);
    expect(parseScore(score).issues[0]?.message).toBe("This wire is looping.");
  });

  it("rejects two wires on the same inlet", () => {
    const score = structuredClone(EXAMPLES[1].score);
    score.wires.push({
      id: "extra",
      source: "in",
      target: "prompt",
      sourceHandle: "out",
      targetHandle: "in",
    });
    const result = parseScore(score);
    expect(result.issues.some((issue) => issue.message.includes("already"))).toBe(
      true,
    );
  });
});
