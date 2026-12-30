"use client";

import {
  Controls,
  ReactFlow,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import type { RunEvent } from "@/lib/engine/run";
import { defaultData } from "@/lib/score/handles";
import {
  flowToScore,
  newId,
  scoreToFlow,
  type MeasureNode as MeasureNodeType,
} from "@/lib/score/flow";
import type { MeasureKind, ScoreDocument } from "@/lib/score/types";
import { Inspector } from "./Inspector";
import { MeasureNode } from "./MeasureNode";
import { Palette } from "./Palette";
import { Timeline } from "./Timeline";

const nodeTypes = { measure: MeasureNode };

type Props = {
  initial: ScoreDocument;
  scoreId?: string;
  readOnly?: boolean;
};

export function Studio({ initial, scoreId, readOnly }: Props) {
  const start = useMemo(() => scoreToFlow(initial), [initial]);
  const [title, setTitle] = useState(initial.title);
  const [nodes, setNodes, onNodesChange] = useNodesState(start.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(start.edges);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState(scoreId);
  const [events, setEvents] = useState<RunEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [apiKey, setApiKey] = useState(() =>
    typeof window === "undefined" ? "" : (sessionStorage.getItem("po_byok") ?? ""),
  );
  const [notice, setNotice] = useState<string | null>(null);

  const selected = nodes.find((node) => node.id === selectedId)?.data.measure ?? null;
  const selectedEdge = edges.find((edge) => edge.id === selectedEdgeId) ?? null;

  const onConnect = useCallback(
    (connection: Connection) => {
      if (readOnly) return;
      setEdges((current) =>
        addEdge(
          {
            ...connection,
            id: newId("wire"),
          },
          current,
        ),
      );
    },
    [readOnly, setEdges],
  );

  function addMeasure(kind: MeasureKind) {
    const id = newId(kind);
    const measure = {
      id,
      kind,
      position: { x: 120 + nodes.length * 24, y: 80 + nodes.length * 18 },
      data: defaultData(kind),
    };
    setNodes((current) => [
      ...current,
      { id, type: "measure", position: measure.position, data: { measure } },
    ]);
    setSelectedId(id);
    setSelectedEdgeId(null);
  }

  function updateMeasure(measure: MeasureNodeType["data"]["measure"]) {
    setNodes((current) =>
      current.map((node) =>
        node.id === measure.id
          ? { ...node, data: { ...node.data, measure } }
          : node,
      ),
    );
  }

  function removeSelected() {
    if (selectedEdgeId) {
      setEdges((current) => current.filter((edge) => edge.id !== selectedEdgeId));
      setSelectedEdgeId(null);
      return;
    }
    if (!selectedId) return;
    setNodes((current) => current.filter((node) => node.id !== selectedId));
    setEdges((current) =>
      current.filter(
        (edge) => edge.source !== selectedId && edge.target !== selectedId,
      ),
    );
    setSelectedId(null);
  }

  function documentNow(): ScoreDocument {
    return flowToScore(title, nodes, edges as Edge[]);
  }

  async function save(): Promise<string | null> {
    setNotice(null);
    const document = documentNow();
    const response = savedId
      ? await fetch(`/api/scores/${savedId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ document }),
        })
      : await fetch("/api/scores", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ document }),
        });
    const payload = await response.json();
    if (!response.ok) {
      setNotice(payload.issues?.[0]?.message ?? payload.error ?? "Could not save.");
      return null;
    }
    const id = savedId ?? (payload.id as string);
    if (!savedId) setSavedId(id);
    setNotice("Saved on this browser.");
    return id;
  }

  async function share() {
    const id = savedId ?? (await save());
    if (!id) {
      setNotice("Save the score before sharing.");
      return;
    }
    const response = await fetch(`/api/scores/${id}/share`, { method: "POST" });
    const payload = await response.json();
    if (!response.ok) {
      setNotice(payload.error ?? "Could not share.");
      return;
    }
    const url = `${window.location.origin}/s/${payload.slug}`;
    setShareUrl(url);
    await navigator.clipboard.writeText(url);
    setNotice("Share link copied.");
  }

  async function run() {
    setBusy(true);
    setError(null);
    setEvents([]);
    setNodes((current) =>
      current.map((node) => ({ ...node, data: { ...node.data, status: undefined } })),
    );

    const response = await fetch("/api/runs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        document: documentNow(),
        scoreId: savedId,
        apiKey: apiKey || undefined,
      }),
    });

    if (!response.ok || !response.body) {
      const payload = await response.json().catch(() => ({}));
      setError(payload.error ?? payload.issues?.[0]?.message ?? "The run failed.");
      setBusy(false);
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split("\n\n");
      buffer = parts.pop() ?? "";
      for (const part of parts) {
        const line = part.replace(/^data: /, "");
        if (!line) continue;
        const event = JSON.parse(line) as RunEvent | { type: "run_id" };
        if (event.type === "run_id") continue;
        setEvents((current) => [...current, event]);
        if (event.type === "node_started") mark(event.measureId, "playing");
        if (event.type === "node_finished") mark(event.measureId, "done");
        if (event.type === "node_skipped") mark(event.measureId, "skipped");
        if (event.type === "run_failed") setError(event.error);
      }
    }
    setBusy(false);
  }

  function mark(id: string, status: string) {
    setNodes((current) =>
      current.map((node) =>
        node.id === id ? { ...node, data: { ...node.data, status } } : node,
      ),
    );
  }

  return (
    <div className="studio">
      <div className="ink-bar" aria-hidden="true">
        <span className="ink-bone" />
        <span className="ink-lamp" />
        <span className="ink-vermilion" />
        <span className="ink-pine" />
        <span className="ink-saffron" />
      </div>
      <header className="studio-bar">
        <Link href="/" className="wordmark">
          Prompt Orchestra
        </Link>
        <input
          className="title-input"
          value={title}
          disabled={readOnly}
          onChange={(event) => setTitle(event.target.value)}
          aria-label="Score title"
        />
        <div className="studio-actions">
          {!readOnly ? (
            <>
              <button type="button" onClick={save}>
                Save
              </button>
              <button type="button" onClick={share}>
                Share
              </button>
            </>
          ) : null}
          <button type="button" className="primary" onClick={run} disabled={busy}>
            {busy ? "Playing…" : "Run this score"}
          </button>
        </div>
      </header>

      <p className="narrow-note">
        The canvas wants a wider window. You can still read the score here.
      </p>

      <div className="studio-body">
        {!readOnly ? (
          <Palette
            apiKey={apiKey}
            onAdd={addMeasure}
            onApiKey={(value) => {
              setApiKey(value);
              sessionStorage.setItem("po_byok", value);
            }}
          />
        ) : (
          <nav className="palette">
            <p className="muted">Shared score. Read only.</p>
          </nav>
        )}

        <div className="canvas-wrap">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={readOnly ? undefined : onNodesChange}
            onEdgesChange={readOnly ? undefined : onEdgesChange}
            onConnect={onConnect}
            onNodeClick={(_, node) => {
              setSelectedId(node.id);
              setSelectedEdgeId(null);
            }}
            onEdgeClick={(_, edge) => {
              setSelectedEdgeId(edge.id);
              setSelectedId(null);
            }}
            onPaneClick={() => {
              setSelectedId(null);
              setSelectedEdgeId(null);
            }}
            onNodesDelete={(deleted) => {
              if (deleted.some((node) => node.id === selectedId)) {
                setSelectedId(null);
              }
            }}
            onEdgesDelete={(deleted) => {
              if (deleted.some((edge) => edge.id === selectedEdgeId)) {
                setSelectedEdgeId(null);
              }
            }}
            deleteKeyCode={readOnly ? null : ["Backspace", "Delete"]}
            defaultEdgeOptions={{ interactionWidth: 28 }}
            fitView
            minZoom={0.15}
            fitViewOptions={{ padding: 56 }}
            onInit={(instance) => {
              requestAnimationFrame(() => {
                instance.fitView({ padding: 56 });
              });
            }}
          >
            <Controls showInteractive={!readOnly} />
          </ReactFlow>
        </div>

        <Inspector
          measure={selected}
          wire={
            selectedEdge
              ? {
                  id: selectedEdge.id,
                  source: selectedEdge.source,
                  target: selectedEdge.target,
                }
              : null
          }
          onChange={updateMeasure}
          onDelete={removeSelected}
          readOnly={readOnly}
        />
      </div>

      {notice ? <p className="notice">{notice}</p> : null}
      {shareUrl ? <p className="notice">{shareUrl}</p> : null}
      <Timeline events={events} error={error} />
    </div>
  );
}
