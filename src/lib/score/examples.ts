import type { ScoreDocument } from "./types";

export type ExampleScore = {
  slug: string;
  blurb: string;
  score: ScoreDocument;
};

export const EXAMPLES: ExampleScore[] = [
  {
    slug: "critique-loop",
    blurb: "Rewrite a short draft, then ask a second model to mark it.",
    score: {
      title: "Critique loop",
      measures: [
        {
          id: "in",
          kind: "input",
          position: { x: 40, y: 160 },
          data: {
            text: "The workshop opens on Thursday. Bring a draft if you have one.",
          },
        },
        {
          id: "rewrite-prompt",
          kind: "prompt",
          position: { x: 280, y: 80 },
          data: {
            template:
              "Rewrite this note so a new student knows what to bring.\n\n{{input}}",
          },
        },
        {
          id: "rewrite",
          kind: "llm",
          position: { x: 540, y: 80 },
          data: {
            system: "You rewrite short notes. Keep the facts.",
            model: "",
            temperature: 0.3,
          },
        },
        {
          id: "critique-prompt",
          kind: "prompt",
          position: { x: 800, y: 80 },
          data: {
            template: "Write a brief critique of this rewrite:\n\n{{input}}",
          },
        },
        {
          id: "critique",
          kind: "llm",
          position: { x: 1060, y: 80 },
          data: {
            system: "You critique drafts in three sentences.",
            model: "",
            temperature: 0.2,
          },
        },
        {
          id: "out",
          kind: "output",
          position: { x: 1320, y: 160 },
          data: { label: "Critique" },
        },
      ],
      wires: [
        wire("w1", "in", "rewrite-prompt"),
        wire("w2", "rewrite-prompt", "rewrite"),
        wire("w3", "rewrite", "critique-prompt"),
        wire("w4", "critique-prompt", "critique"),
        wire("w5", "critique", "out"),
      ],
    },
  },
  {
    slug: "json-card",
    blurb: "Turn messy notes into a small JSON card, then pull the title out.",
    score: {
      title: "JSON card",
      measures: [
        {
          id: "in",
          kind: "input",
          position: { x: 40, y: 140 },
          data: {
            text: "night market, friday, two tags draft and rehearsal, keep it short",
          },
        },
        {
          id: "prompt",
          kind: "prompt",
          position: { x: 280, y: 140 },
          data: {
            template:
              "Return JSON only, with keys title, tags, and summary.\n\n{{input}}",
          },
        },
        {
          id: "model",
          kind: "llm",
          position: { x: 540, y: 140 },
          data: {
            system: "Reply with JSON and nothing else.",
            model: "",
            temperature: 0,
          },
        },
        {
          id: "json",
          kind: "json",
          position: { x: 800, y: 140 },
          data: { path: "title" },
        },
        {
          id: "out",
          kind: "output",
          position: { x: 1060, y: 140 },
          data: { label: "Title" },
        },
      ],
      wires: [
        wire("w1", "in", "prompt"),
        wire("w2", "prompt", "model"),
        wire("w3", "model", "json"),
        wire("w4", "json", "out"),
      ],
    },
  },
  {
    slug: "branching-explainer",
    blurb: "If the question mentions music, take one path. Otherwise take the other.",
    score: {
      title: "Branching explainer",
      measures: [
        {
          id: "in",
          kind: "input",
          position: { x: 40, y: 180 },
          data: { text: "How do I count a bar of 6/8?" },
        },
        {
          id: "gate",
          kind: "if",
          position: { x: 280, y: 180 },
          data: { mode: "contains", needle: "bar" },
        },
        {
          id: "music-prompt",
          kind: "prompt",
          position: { x: 540, y: 60 },
          data: {
            template: "Explain this music question in plain language:\n\n{{input}}",
          },
        },
        {
          id: "music-model",
          kind: "llm",
          position: { x: 800, y: 60 },
          data: {
            system: "You teach music to beginners.",
            model: "",
            temperature: 0.3,
          },
        },
        {
          id: "other-prompt",
          kind: "prompt",
          position: { x: 540, y: 300 },
          data: {
            template: "Answer this as a short encyclopedia note:\n\n{{input}}",
          },
        },
        {
          id: "other-model",
          kind: "llm",
          position: { x: 800, y: 300 },
          data: {
            system: "You write short factual notes.",
            model: "",
            temperature: 0.3,
          },
        },
        {
          id: "merge",
          kind: "merge",
          position: { x: 1060, y: 180 },
          data: { joiner: "\n\n" },
        },
        {
          id: "out",
          kind: "output",
          position: { x: 1300, y: 180 },
          data: { label: "Answer" },
        },
      ],
      wires: [
        wire("w1", "in", "gate"),
        {
          id: "w2",
          source: "gate",
          target: "music-prompt",
          sourceHandle: "yes",
          targetHandle: "in",
        },
        {
          id: "w3",
          source: "gate",
          target: "other-prompt",
          sourceHandle: "no",
          targetHandle: "in",
        },
        wire("w4", "music-prompt", "music-model"),
        wire("w5", "other-prompt", "other-model"),
        {
          id: "w6",
          source: "music-model",
          target: "merge",
          sourceHandle: "out",
          targetHandle: "a",
        },
        {
          id: "w7",
          source: "other-model",
          target: "merge",
          sourceHandle: "out",
          targetHandle: "b",
        },
        wire("w8", "merge", "out"),
      ],
    },
  },
];

export function exampleBySlug(slug: string): ExampleScore | undefined {
  return EXAMPLES.find((example) => example.slug === slug);
}

function wire(id: string, source: string, target: string) {
  return {
    id,
    source,
    target,
    sourceHandle: "out" as const,
    targetHandle: "in" as const,
  };
}
