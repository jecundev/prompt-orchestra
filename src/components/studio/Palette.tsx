"use client";

import { KIND_HINT, KIND_LABEL } from "@/lib/score/handles";
import { MEASURE_KINDS, type MeasureKind } from "@/lib/score/types";

type Props = {
  apiKey: string;
  onAdd: (kind: MeasureKind) => void;
  onApiKey: (value: string) => void;
};

export function Palette({ apiKey, onAdd, onApiKey }: Props) {
  return (
    <nav className="palette" aria-label="Add a measure">
      {MEASURE_KINDS.map((kind) => (
        <button
          key={kind}
          type="button"
          className={`palette-btn kind-${kind}`}
          onClick={() => onAdd(kind)}
        >
          <span className="palette-icon" aria-hidden="true">
            <KindIcon kind={kind} />
          </span>
          <span>{KIND_LABEL[kind]}</span>
          <span className="palette-tip" role="tooltip">
            {KIND_HINT[kind]}
          </span>
        </button>
      ))}
      <label className="byok">
        Your key
        <input
          type="password"
          value={apiKey}
          autoComplete="off"
          placeholder="Optional"
          onChange={(event) => onApiKey(event.target.value)}
        />
      </label>
    </nav>
  );
}

function KindIcon({ kind }: { kind: MeasureKind }) {
  switch (kind) {
    case "input":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path d="M4 5.5h12M4 10h8M4 14.5h10" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "prompt":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="M5 4.5h10v11H5z"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path d="M7.5 8h5M7.5 11h3.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "llm":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="M4 11.5c1.4-3.4 2.4-3.4 3.6 0s2.2 3.4 3.6 0 2.2-3.4 3.6 0"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
      );
    case "json":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path
            d="M7 5.2c-1.6 0-2 .8-2 2.2v1.2c0 .8-.4 1.4-1.2 1.4.8 0 1.2.6 1.2 1.4v1.2c0 1.4.4 2.2 2 2.2"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="M13 5.2c1.6 0 2 .8 2 2.2v1.2c0 .8.4 1.4 1.2 1.4-.8 0-1.2.6-1.2 1.4v1.2c0 1.4-.4 2.2-2 2.2"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
      );
    case "if":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path d="M10 3.8 16 10l-6 6.2L4 10 10 3.8Z" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "merge":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path d="M4 6h5l3 4h4M4 14h5l3-4" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "output":
      return (
        <svg viewBox="0 0 20 20" fill="none">
          <path d="M4.5 10h9" stroke="currentColor" strokeWidth="1.6" />
          <path d="M11 6.5 15.5 10 11 13.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
  }
}
