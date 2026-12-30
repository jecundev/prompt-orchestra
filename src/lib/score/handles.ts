import type { MeasureKind } from "./types";

export const SOURCE_HANDLES: Record<MeasureKind, Array<"out" | "yes" | "no">> = {
  input: ["out"],
  prompt: ["out"],
  llm: ["out"],
  json: ["out"],
  if: ["yes", "no"],
  merge: ["out"],
  output: [],
};

export const TARGET_HANDLES: Record<MeasureKind, Array<"in" | "a" | "b">> = {
  input: [],
  prompt: ["in"],
  llm: ["in"],
  json: ["in"],
  if: ["in"],
  merge: ["a", "b"],
  output: ["in"],
};

export function defaultData(kind: MeasureKind) {
  switch (kind) {
    case "input":
      return { text: "" };
    case "prompt":
      return { template: "{{input}}" };
    case "llm":
      return {
        system: "You are a careful editor. Keep the reply short.",
        model: "",
        temperature: 0.4,
      };
    case "json":
      return { path: "" };
    case "if":
      return { mode: "contains" as const, needle: "" };
    case "merge":
      return { joiner: "\n\n" };
    case "output":
      return { label: "Result" };
  }
}

export const KIND_LABEL: Record<MeasureKind, string> = {
  input: "Input",
  prompt: "Prompt",
  llm: "Model",
  json: "JSON",
  if: "If",
  merge: "Merge",
  output: "Output",
};

export const KIND_HINT: Record<MeasureKind, string> = {
  input: "The starting text for this score.",
  prompt: "Wrap the incoming text in a template.",
  llm: "Send the prompt to a language model.",
  json: "Pull one field out of a JSON reply.",
  if: "Split the score into yes and no paths.",
  merge: "Join the two incoming wires.",
  output: "The card you read at the end.",
};
