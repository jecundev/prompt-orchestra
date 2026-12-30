import { z } from "zod";
import { MAX_MEASURES, MAX_TEXT, MAX_WIRES, MEASURE_KINDS } from "./types";

const pointSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
});

const inputData = z.object({ text: z.string().max(MAX_TEXT) });
const promptData = z.object({ template: z.string().max(MAX_TEXT) });
const llmData = z.object({
  system: z.string().max(MAX_TEXT),
  model: z.string().max(80),
  temperature: z.number().min(0).max(2),
});
const jsonData = z.object({ path: z.string().max(200) });
const ifData = z.object({
  mode: z.enum(["contains", "equals"]),
  needle: z.string().max(400),
});
const mergeData = z.object({ joiner: z.string().max(40) });
const outputData = z.object({ label: z.string().max(80) });

const measureSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string().min(1).max(64),
    kind: z.literal("input"),
    position: pointSchema,
    data: inputData,
  }),
  z.object({
    id: z.string().min(1).max(64),
    kind: z.literal("prompt"),
    position: pointSchema,
    data: promptData,
  }),
  z.object({
    id: z.string().min(1).max(64),
    kind: z.literal("llm"),
    position: pointSchema,
    data: llmData,
  }),
  z.object({
    id: z.string().min(1).max(64),
    kind: z.literal("json"),
    position: pointSchema,
    data: jsonData,
  }),
  z.object({
    id: z.string().min(1).max(64),
    kind: z.literal("if"),
    position: pointSchema,
    data: ifData,
  }),
  z.object({
    id: z.string().min(1).max(64),
    kind: z.literal("merge"),
    position: pointSchema,
    data: mergeData,
  }),
  z.object({
    id: z.string().min(1).max(64),
    kind: z.literal("output"),
    position: pointSchema,
    data: outputData,
  }),
]);

export const scoreDocumentSchema = z.object({
  title: z.string().trim().min(1).max(80),
  measures: z.array(measureSchema).max(MAX_MEASURES),
  wires: z
    .array(
      z.object({
        id: z.string().min(1).max(64),
        source: z.string().min(1).max(64),
        target: z.string().min(1).max(64),
        sourceHandle: z.enum(["out", "yes", "no"]),
        targetHandle: z.enum(["in", "a", "b"]),
      }),
    )
    .max(MAX_WIRES),
});

export const measureKindSchema = z.enum(MEASURE_KINDS);
