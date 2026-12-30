import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

export type LlmRequest = {
  system: string;
  prompt: string;
  model: string;
  temperature: number;
  apiKey?: string;
  onToken: (text: string) => void;
};

export type LlmClient = {
  stream(request: LlmRequest): Promise<string>;
};

export function defaultModel(): string {
  return process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini";
}

export function createLlmClient(): LlmClient {
  if (process.env.LLM_MOCK === "1") return mockClient();
  return liveClient();
}

function liveClient(): LlmClient {
  return {
    async stream(request) {
      const apiKey = request.apiKey || process.env.OPENAI_API_KEY;
      if (!apiKey) {
        throw new Error(
          "No model key. Add OPENAI_API_KEY, or paste your own key in the studio.",
        );
      }

      const baseURL = process.env.OPENAI_BASE_URL?.trim();
      const openai = createOpenAI({
        apiKey,
        ...(baseURL ? { baseURL } : {}),
      });
      const modelId = request.model.trim() || defaultModel();
      // llama.cpp and most local servers only speak Chat Completions.
      const model = baseURL ? openai.chat(modelId) : openai(modelId);

      const result = streamText({
        model,
        instructions: request.system || undefined,
        prompt: request.prompt,
        temperature: request.temperature,
      });

      let full = "";
      for await (const delta of result.textStream) {
        full += delta;
        request.onToken(delta);
      }
      return full;
    },
  };
}

function mockClient(): LlmClient {
  return {
    async stream(request) {
      const reply = mockReply(request.prompt, request.system);
      for (const chunk of chunkText(reply)) {
        request.onToken(chunk);
        await wait(12);
      }
      return reply;
    },
  };
}

function mockReply(prompt: string, system: string): string {
  const haystack = `${system}\n${prompt}`.toLowerCase();
  if (haystack.includes("json") || haystack.includes("structured")) {
    return JSON.stringify(
      {
        title: "Night market",
        tags: ["draft", "rehearsal"],
        summary: prompt.slice(0, 140) || "A short card from the rehearsal model.",
      },
      null,
      2,
    );
  }
  if (haystack.includes("critique")) {
    return "The draft is clear enough to keep. Tighten the last sentence and name the audience.";
  }
  const clipped = prompt.trim().slice(0, 220) || "an empty page";
  return `Rehearsal model, reading: ${clipped}`;
}

function chunkText(text: string): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += 18) {
    chunks.push(text.slice(i, i + 18));
  }
  return chunks;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
