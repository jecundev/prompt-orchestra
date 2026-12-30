"use client";

import { KIND_LABEL } from "@/lib/score/handles";
import type { Measure } from "@/lib/score/types";

type WirePreview = {
  id: string;
  source: string;
  target: string;
};

type Props = {
  measure: Measure | null;
  wire: WirePreview | null;
  onChange: (measure: Measure) => void;
  onDelete: () => void;
  readOnly?: boolean;
};

export function Inspector({
  measure,
  wire,
  onChange,
  onDelete,
  readOnly,
}: Props) {
  if (wire && !measure) {
    return (
      <aside className="inspector">
        <div className="inspector-head">
          <h2>Wire</h2>
          {!readOnly ? (
            <button type="button" className="text-btn" onClick={onDelete}>
              Remove
            </button>
          ) : null}
        </div>
        <p className="muted">
          {wire.source} → {wire.target}
        </p>
      </aside>
    );
  }

  if (!measure) {
    return (
      <aside className="inspector">
        <h2>Measure</h2>
        <p className="muted">
          Pick a card or a wire on the staff, or add a card from the palette.
        </p>
      </aside>
    );
  }

  return (
    <aside className="inspector">
      <div className="inspector-head">
        <h2>{KIND_LABEL[measure.kind]}</h2>
        {!readOnly ? (
          <button type="button" className="text-btn" onClick={onDelete}>
            Remove
          </button>
        ) : null}
      </div>
      {fields(measure, onChange, readOnly)}
    </aside>
  );
}

function fields(
  measure: Measure,
  onChange: (measure: Measure) => void,
  readOnly?: boolean,
) {
  const set = (data: Measure["data"]) => onChange({ ...measure, data });

  switch (measure.kind) {
    case "input":
      return (
        <label>
          Text
          <textarea
            disabled={readOnly}
            value={(measure.data as { text: string }).text}
            onChange={(event) => set({ text: event.target.value })}
          />
        </label>
      );
    case "prompt":
      return (
        <label>
          Template
          <textarea
            disabled={readOnly}
            value={(measure.data as { template: string }).template}
            onChange={(event) => set({ template: event.target.value })}
          />
          <span className="hint">Use {"{{input}}"} where the wire should land.</span>
        </label>
      );
    case "llm": {
      const data = measure.data as {
        system: string;
        model: string;
        temperature: number;
      };
      return (
        <>
          <label>
            System
            <textarea
              disabled={readOnly}
              value={data.system}
              onChange={(event) => set({ ...data, system: event.target.value })}
            />
          </label>
          <label>
            Model
            <input
              disabled={readOnly}
              value={data.model}
              placeholder="Leave blank for the house model"
              onChange={(event) => set({ ...data, model: event.target.value })}
            />
          </label>
          <label>
            Temperature
            <input
              disabled={readOnly}
              type="number"
              min={0}
              max={2}
              step={0.1}
              value={data.temperature}
              onChange={(event) =>
                set({ ...data, temperature: Number(event.target.value) })
              }
            />
          </label>
        </>
      );
    }
    case "json":
      return (
        <label>
          Path
          <input
            disabled={readOnly}
            value={(measure.data as { path: string }).path}
            placeholder="title or tags.0"
            onChange={(event) => set({ path: event.target.value })}
          />
        </label>
      );
    case "if": {
      const data = measure.data as {
        mode: "contains" | "equals";
        needle: string;
      };
      return (
        <>
          <label>
            Test
            <select
              disabled={readOnly}
              value={data.mode}
              onChange={(event) =>
                set({
                  ...data,
                  mode: event.target.value as "contains" | "equals",
                })
              }
            >
              <option value="contains">Contains</option>
              <option value="equals">Equals</option>
            </select>
          </label>
          <label>
            Needle
            <input
              disabled={readOnly}
              value={data.needle}
              onChange={(event) => set({ ...data, needle: event.target.value })}
            />
          </label>
        </>
      );
    }
    case "merge":
      return (
        <label>
          Joiner
          <input
            disabled={readOnly}
            value={(measure.data as { joiner: string }).joiner}
            onChange={(event) => set({ joiner: event.target.value })}
          />
        </label>
      );
    case "output":
      return (
        <label>
          Label
          <input
            disabled={readOnly}
            value={(measure.data as { label: string }).label}
            onChange={(event) => set({ label: event.target.value })}
          />
        </label>
      );
  }
}
