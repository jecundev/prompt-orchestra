# Prompt Orchestra

I built this as a public sketch of full-stack work: a Next.js studio, Postgres, and a language-model loop you can actually watch. It is a toy. It is not a product, and I am not selling it.

You draw a short score of cards — input, prompt, model, JSON, if, merge, output — then run it. Each card shows what it received, what it returned, and how long it took.

![The studio after a JSON card run](docs/studio.png)

## Try it

The live demo uses a shared key with a small hourly budget. If the budget is gone, paste your own OpenAI-compatible key in the studio. The key stays in the browser tab.

To run it yourself:

```bash
cp .env.example .env.local
docker compose up -d
pnpm install
pnpm db:migrate
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). If that port is busy, `pnpm dev --port 3010`. For an offline rehearsal, set `LLM_MOCK=1` in `.env.local`. The studio will stream canned replies and never call a model.

A local llama.cpp server works if you set `OPENAI_BASE_URL` and leave a dummy `OPENAI_API_KEY`.

## What is in the box

- Next.js App Router, TypeScript, React Flow
- Postgres through Drizzle
- A small DAG runner: cycle checks, parallel layers, skipped branches
- Cookie drafts, read-only share links, run history for the current session

The runner and the validators have unit tests. CI also opens an example score in Chromium and checks that a run finishes.

## Limits

The canvas wants a desktop window. There are no accounts, no teams, and no marketplace. See [NOTES.md](NOTES.md) for the decisions behind those limits.

## License

MIT. Jean Carlo Uzcátegui.
