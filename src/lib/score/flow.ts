import type { Edge, Node } from "@xyflow/react";
import type { Measure, ScoreDocument, Wire } from "./types";

export type MeasureNode = Node<{ measure: Measure; status?: string }, "measure">;

export function scoreToFlow(score: ScoreDocument): {
  nodes: MeasureNode[];
  edges: Edge[];
} {
  return {
    nodes: score.measures.map((measure) => ({
      id: measure.id,
      type: "measure",
      position: measure.position,
      data: { measure },
    })),
    edges: score.wires.map((wire) => ({
      id: wire.id,
      source: wire.source,
      target: wire.target,
      sourceHandle: wire.sourceHandle,
      targetHandle: wire.targetHandle,
    })),
  };
}

export function flowToScore(
  title: string,
  nodes: MeasureNode[],
  edges: Edge[],
): ScoreDocument {
  return {
    title,
    measures: nodes.map((node) => ({
      ...node.data.measure,
      position: node.position,
    })),
    wires: edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: (edge.sourceHandle ?? "out") as Wire["sourceHandle"],
      targetHandle: (edge.targetHandle ?? "in") as Wire["targetHandle"],
    })),
  };
}

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
