"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { KIND_LABEL } from "@/lib/score/handles";
import type { MeasureNode as MeasureNodeType } from "@/lib/score/flow";

export function MeasureNode({ data, selected }: NodeProps<MeasureNodeType>) {
  const measure = data.measure;
  const status = data.status;

  return (
    <div
      className={`measure-card kind-${measure.kind} ${selected ? "is-selected" : ""} ${status ? `is-${status}` : ""}`}
      data-kind={measure.kind}
    >
      {measure.kind !== "input" && measure.kind !== "merge" ? (
        <Handle type="target" id="in" position={Position.Left} />
      ) : null}
      {measure.kind === "merge" ? (
        <>
          <Handle
            type="target"
            id="a"
            position={Position.Left}
            style={{ top: "32%" }}
          />
          <Handle
            type="target"
            id="b"
            position={Position.Left}
            style={{ top: "68%" }}
          />
        </>
      ) : null}

      <p className="measure-kind">{KIND_LABEL[measure.kind]}</p>
      <p className="measure-preview">{preview(measure)}</p>

      {measure.kind === "if" ? (
        <>
          <Handle
            type="source"
            id="yes"
            position={Position.Right}
            style={{ top: "32%" }}
          />
          <Handle
            type="source"
            id="no"
            position={Position.Right}
            style={{ top: "68%" }}
          />
        </>
      ) : null}
      {measure.kind !== "if" && measure.kind !== "output" ? (
        <Handle type="source" id="out" position={Position.Right} />
      ) : null}
    </div>
  );
}

function preview(measure: MeasureNodeType["data"]["measure"]): string {
  switch (measure.kind) {
    case "input":
      return (measure.data as { text: string }).text || "Empty page";
    case "prompt":
      return (measure.data as { template: string }).template;
    case "llm":
      return (measure.data as { system: string }).system;
    case "json":
      return (measure.data as { path: string }).path || "Whole document";
    case "if":
      return `If ${(measure.data as { needle: string }).needle || "…"}`;
    case "merge":
      return "Join A and B";
    case "output":
      return (measure.data as { label: string }).label;
  }
}
