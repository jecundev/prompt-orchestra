import { SOURCE_HANDLES, TARGET_HANDLES } from "./handles";
import { scoreDocumentSchema } from "./schema";
import type { Measure, ScoreDocument, Wire } from "./types";

export type ScoreIssue = { path: string; message: string };

export function parseScore(input: unknown): {
  score?: ScoreDocument;
  issues: ScoreIssue[];
} {
  const parsed = scoreDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    };
  }

  const issues = inspectScore(parsed.data);
  if (issues.length > 0) return { issues };
  return { score: parsed.data, issues: [] };
}

export function inspectScore(score: ScoreDocument): ScoreIssue[] {
  const issues: ScoreIssue[] = [];
  const byId = new Map<string, Measure>();

  for (const measure of score.measures) {
    if (byId.has(measure.id)) {
      issues.push({
        path: measure.id,
        message: "Two measures share the same id.",
      });
    }
    byId.set(measure.id, measure);
  }

  const wireIds = new Set<string>();
  const occupiedTargets = new Set<string>();

  for (const wire of score.wires) {
    if (wireIds.has(wire.id)) {
      issues.push({ path: wire.id, message: "Two wires share the same id." });
    }
    wireIds.add(wire.id);

    const source = byId.get(wire.source);
    const target = byId.get(wire.target);
    if (!source || !target) {
      issues.push({
        path: wire.id,
        message: "A wire points at a missing measure.",
      });
      continue;
    }
    if (source.id === target.id) {
      issues.push({ path: wire.id, message: "A measure cannot feed itself." });
    }
    if (!SOURCE_HANDLES[source.kind].includes(wire.sourceHandle)) {
      issues.push({
        path: wire.id,
        message: `${source.kind} has no ${wire.sourceHandle} outlet.`,
      });
    }
    if (!TARGET_HANDLES[target.kind].includes(wire.targetHandle)) {
      issues.push({
        path: wire.id,
        message: `${target.kind} has no ${wire.targetHandle} inlet.`,
      });
    }

    const slot = `${wire.target}:${wire.targetHandle}`;
    if (occupiedTargets.has(slot)) {
      issues.push({
        path: wire.id,
        message: "That inlet already has a wire.",
      });
    }
    occupiedTargets.add(slot);
  }

  if (hasCycle(score.measures, score.wires)) {
    issues.push({ path: "wires", message: "This wire is looping." });
  }

  return issues;
}

export function hasCycle(measures: Measure[], wires: Wire[]): boolean {
  const outgoing = new Map<string, string[]>();
  for (const measure of measures) outgoing.set(measure.id, []);
  for (const wire of wires) {
    outgoing.get(wire.source)?.push(wire.target);
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();

  const walk = (id: string): boolean => {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    for (const next of outgoing.get(id) ?? []) {
      if (walk(next)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  };

  return measures.some((measure) => walk(measure.id));
}

export function layersFor(measures: Measure[], wires: Wire[]): string[][] {
  const indegree = new Map<string, number>();
  const outgoing = new Map<string, string[]>();
  for (const measure of measures) {
    indegree.set(measure.id, 0);
    outgoing.set(measure.id, []);
  }
  for (const wire of wires) {
    indegree.set(wire.target, (indegree.get(wire.target) ?? 0) + 1);
    outgoing.get(wire.source)?.push(wire.target);
  }

  const layers: string[][] = [];
  let ready = measures
    .filter((measure) => (indegree.get(measure.id) ?? 0) === 0)
    .map((measure) => measure.id);

  const seen = new Set<string>();
  while (ready.length > 0) {
    layers.push(ready);
    const next: string[] = [];
    for (const id of ready) {
      seen.add(id);
      for (const child of outgoing.get(id) ?? []) {
        const left = (indegree.get(child) ?? 0) - 1;
        indegree.set(child, left);
        if (left === 0) next.push(child);
      }
    }
    ready = next;
  }

  if (seen.size !== measures.length) {
    throw new Error("This wire is looping.");
  }
  return layers;
}
