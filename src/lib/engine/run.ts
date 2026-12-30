import type { LlmClient } from "../llm/client";
import { TARGET_HANDLES } from "../score/handles";
import { layersFor, parseScore } from "../score/validate";
import type {
  IfData,
  InputData,
  JsonData,
  LlmData,
  Measure,
  MergeData,
  PromptData,
  ScoreDocument,
  Wire,
} from "../score/types";
import { readJsonPath } from "./json-path";

export type RunEvent =
  | { type: "run_started" }
  | { type: "node_started"; measureId: string; input: string }
  | { type: "token"; measureId: string; text: string }
  | {
      type: "node_finished";
      measureId: string;
      output: string;
      latencyMs: number;
    }
  | { type: "node_skipped"; measureId: string }
  | { type: "run_finished"; outputs: Record<string, string> }
  | { type: "run_failed"; error: string; measureId?: string };

export type RunOptions = {
  llm: LlmClient;
  apiKey?: string;
  defaultModel: string;
};

type OutletValue = {
  measureId: string;
  handle: Wire["sourceHandle"];
  text: string;
};

export async function* runScore(
  document: ScoreDocument,
  options: RunOptions,
): AsyncGenerator<RunEvent> {
  const parsed = parseScore(document);
  if (!parsed.score) {
    yield {
      type: "run_failed",
      error: parsed.issues[0]?.message ?? "This score is not playable.",
    };
    return;
  }

  const score = parsed.score;
  const queue = createQueue<RunEvent>();
  const work = playScore(score, options, (event) => queue.push(event)).finally(
    () => queue.close(),
  );

  yield* queue.iterate();
  await work;
}

async function playScore(
  score: ScoreDocument,
  options: RunOptions,
  emit: (event: RunEvent) => void,
) {
  emit({ type: "run_started" });

  const byId = new Map(score.measures.map((measure) => [measure.id, measure]));
  const incoming = groupIncoming(score.wires);
  const produced = new Map<string, OutletValue[]>();
  const outputs: Record<string, string> = {};

  try {
    for (const layer of layersFor(score.measures, score.wires)) {
      const results = await Promise.all(
        layer.map(async (id) => {
          const measure = byId.get(id);
          if (!measure) throw new Error("A measure vanished mid-run.");
          return playMeasure(
            measure,
            incoming.get(id) ?? [],
            produced,
            options,
            emit,
          );
        }),
      );

      for (const result of results) {
        if (result.skipped) continue;
        produced.set(result.measureId, result.outlets);
        if (result.kind === "output") {
          outputs[result.measureId] = result.output;
        }
      }
    }
    emit({ type: "run_finished", outputs });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The run failed.";
    const measureId =
      error instanceof MeasureError ? error.measureId : undefined;
    emit({ type: "run_failed", error: message, measureId });
  }
}

class MeasureError extends Error {
  measureId: string;
  constructor(measureId: string, message: string) {
    super(message);
    this.measureId = measureId;
  }
}

async function playMeasure(
  measure: Measure,
  wires: Wire[],
  produced: Map<string, OutletValue[]>,
  options: RunOptions,
  emit: (event: RunEvent) => void,
): Promise<{
  measureId: string;
  kind: Measure["kind"];
  skipped: boolean;
  outlets: OutletValue[];
  output: string;
}> {
  const inputs = collectInputs(measure, wires, produced);

  if (inputs.skipped) {
    emit({ type: "node_skipped", measureId: measure.id });
    return {
      measureId: measure.id,
      kind: measure.kind,
      skipped: true,
      outlets: [],
      output: "",
    };
  }

  const started = Date.now();
  emit({
    type: "node_started",
    measureId: measure.id,
    input: inputs.preview,
  });

  try {
    const played = await execute(measure, inputs, options, (text) => {
      emit({ type: "token", measureId: measure.id, text });
    });
    emit({
      type: "node_finished",
      measureId: measure.id,
      output: played.output,
      latencyMs: Date.now() - started,
    });
    return {
      measureId: measure.id,
      kind: measure.kind,
      skipped: false,
      outlets: played.outlets,
      output: played.output,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Measure failed.";
    throw new MeasureError(measure.id, message);
  }
}

function collectInputs(
  measure: Measure,
  wires: Wire[],
  produced: Map<string, OutletValue[]>,
): {
  skipped: boolean;
  preview: string;
  byHandle: Partial<Record<Wire["targetHandle"], string>>;
} {
  const needed = TARGET_HANDLES[measure.kind];
  if (needed.length === 0) {
    const text = (measure.data as InputData).text;
    return { skipped: false, preview: text, byHandle: {} };
  }

  const byHandle: Partial<Record<Wire["targetHandle"], string>> = {};
  let live = 0;
  for (const handle of needed) {
    const wire = wires.find((item) => item.targetHandle === handle);
    if (!wire) continue;
    const outlets = produced.get(wire.source) ?? [];
    const match = outlets.find((item) => item.handle === wire.sourceHandle);
    if (!match) continue;
    byHandle[handle] = match.text;
    live += 1;
  }

  if (live === 0) {
    return { skipped: true, preview: "", byHandle };
  }

  const preview =
    measure.kind === "merge"
      ? [byHandle.a, byHandle.b].filter(Boolean).join("\n---\n")
      : (byHandle.in ?? "");
  return { skipped: false, preview, byHandle };
}

async function execute(
  measure: Measure,
  inputs: {
    preview: string;
    byHandle: Partial<Record<Wire["targetHandle"], string>>;
  },
  options: RunOptions,
  onToken: (text: string) => void,
): Promise<{ output: string; outlets: OutletValue[] }> {
  switch (measure.kind) {
    case "input": {
      const text = (measure.data as InputData).text;
      return {
        output: text,
        outlets: [{ measureId: measure.id, handle: "out", text }],
      };
    }
    case "prompt": {
      const template = (measure.data as PromptData).template;
      const text = template.replaceAll("{{input}}", inputs.byHandle.in ?? "");
      return {
        output: text,
        outlets: [{ measureId: measure.id, handle: "out", text }],
      };
    }
    case "llm": {
      const data = measure.data as LlmData;
      const text = await options.llm.stream({
        system: data.system,
        prompt: inputs.byHandle.in ?? "",
        model: data.model.trim() || options.defaultModel,
        temperature: data.temperature,
        apiKey: options.apiKey,
        onToken,
      });
      return {
        output: text,
        outlets: [{ measureId: measure.id, handle: "out", text }],
      };
    }
    case "json": {
      const text = readJsonPath(
        inputs.byHandle.in ?? "",
        (measure.data as JsonData).path,
      );
      return {
        output: text,
        outlets: [{ measureId: measure.id, handle: "out", text }],
      };
    }
    case "if": {
      const data = measure.data as IfData;
      const source = inputs.byHandle.in ?? "";
      const pass =
        data.mode === "equals"
          ? source.trim() === data.needle.trim()
          : source.toLowerCase().includes(data.needle.toLowerCase());
      const handle = pass ? "yes" : "no";
      return {
        output: pass ? "yes" : "no",
        outlets: [{ measureId: measure.id, handle, text: source }],
      };
    }
    case "merge": {
      const joiner = (measure.data as MergeData).joiner;
      const text = [inputs.byHandle.a, inputs.byHandle.b]
        .filter((part) => part !== undefined)
        .join(joiner);
      return {
        output: text,
        outlets: [{ measureId: measure.id, handle: "out", text }],
      };
    }
    case "output": {
      const text = inputs.byHandle.in ?? "";
      return { output: text, outlets: [] };
    }
  }
}

function groupIncoming(wires: Wire[]): Map<string, Wire[]> {
  const map = new Map<string, Wire[]>();
  for (const wire of wires) {
    const list = map.get(wire.target) ?? [];
    list.push(wire);
    map.set(wire.target, list);
  }
  return map;
}

function createQueue<T>() {
  const items: T[] = [];
  let closed = false;
  let wake: (() => void) | null = null;

  return {
    push(item: T) {
      items.push(item);
      wake?.();
    },
    close() {
      closed = true;
      wake?.();
    },
    async *iterate() {
      while (!closed || items.length > 0) {
        if (items.length === 0) {
          await new Promise<void>((resolve) => {
            wake = resolve;
          });
          wake = null;
          continue;
        }
        yield items.shift() as T;
      }
    },
  };
}
