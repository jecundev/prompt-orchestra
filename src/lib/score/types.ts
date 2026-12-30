export const MEASURE_KINDS = [
  "input",
  "prompt",
  "llm",
  "json",
  "if",
  "merge",
  "output",
] as const;

export type MeasureKind = (typeof MEASURE_KINDS)[number];

export type Point = { x: number; y: number };

export type InputData = { text: string };
export type PromptData = { template: string };
export type LlmData = { system: string; model: string; temperature: number };
export type JsonData = { path: string };
export type IfData = { mode: "contains" | "equals"; needle: string };
export type MergeData = { joiner: string };
export type OutputData = { label: string };

export type MeasureData =
  | InputData
  | PromptData
  | LlmData
  | JsonData
  | IfData
  | MergeData
  | OutputData;

export type Measure = {
  id: string;
  kind: MeasureKind;
  position: Point;
  data: MeasureData;
};

export type Wire = {
  id: string;
  source: string;
  target: string;
  sourceHandle: "out" | "yes" | "no";
  targetHandle: "in" | "a" | "b";
};

export type ScoreDocument = {
  title: string;
  measures: Measure[];
  wires: Wire[];
};

export const MAX_MEASURES = 16;
export const MAX_WIRES = 32;
export const MAX_TEXT = 8_000;
