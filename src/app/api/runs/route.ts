import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { runNodes, runs } from "@/lib/db/schema";
import { runScore } from "@/lib/engine/run";
import { createLlmClient, defaultModel } from "@/lib/llm/client";
import { takeRunSlot } from "@/lib/rate-limit";
import { parseScore } from "@/lib/score/validate";
import { clientIp, requireSession } from "@/lib/session";

export async function POST(request: Request) {
  const sessionId = await requireSession();
  const body = (await request.json()) as {
    document?: unknown;
    scoreId?: string;
    apiKey?: string;
  };

  const parsed = parseScore(body.document);
  if (!parsed.score) {
    return Response.json({ issues: parsed.issues }, { status: 400 });
  }

  const ownKey = body.apiKey?.trim();
  const sessionLimit = ownKey ? 40 : 8;
  const ipLimit = ownKey ? 60 : 20;
  const sessionOk = await takeRunSlot(`session:${sessionId}`, sessionLimit);
  const ipOk = await takeRunSlot(`ip:${clientIp(request)}`, ipLimit);
  if (!sessionOk || !ipOk) {
    return Response.json(
      { error: "Demo budget used up. Try again later, or paste your own key." },
      { status: 429 },
    );
  }

  const runId = crypto.randomUUID();
  await db().insert(runs).values({
    id: runId,
    sessionId,
    scoreId: body.scoreId || null,
    status: "running",
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (payload: unknown) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
        );
      };

      send({ type: "run_id", runId });

      try {
        for await (const event of runScore(parsed.score!, {
          llm: createLlmClient(),
          apiKey: ownKey,
          defaultModel: defaultModel(),
        })) {
          send(event);
          if (event.type === "node_started") {
            await db().insert(runNodes).values({
              id: crypto.randomUUID(),
              runId,
              measureId: event.measureId,
              status: "running",
              input: event.input,
            });
          }
          if (event.type === "node_finished") {
            await db()
              .update(runNodes)
              .set({
                status: "done",
                output: event.output,
                latencyMs: event.latencyMs,
              })
              .where(
                and(
                  eq(runNodes.runId, runId),
                  eq(runNodes.measureId, event.measureId),
                ),
              );
          }
          if (event.type === "node_skipped") {
            await db().insert(runNodes).values({
              id: crypto.randomUUID(),
              runId,
              measureId: event.measureId,
              status: "skipped",
            });
          }
          if (event.type === "run_finished") {
            await db()
              .update(runs)
              .set({ status: "done", finishedAt: new Date() })
              .where(eq(runs.id, runId));
          }
          if (event.type === "run_failed") {
            await db()
              .update(runs)
              .set({
                status: "failed",
                error: event.error,
                finishedAt: new Date(),
              })
              .where(eq(runs.id, runId));
          }
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "The run failed.";
        send({ type: "run_failed", error: message });
        await db()
          .update(runs)
          .set({ status: "failed", error: message, finishedAt: new Date() })
          .where(eq(runs.id, runId));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
