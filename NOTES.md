# Notes

A few decisions I made while building this, so the repo is easier to read.

**No JavaScript cards.** A code node would make the toy more powerful and much easier to abuse on a public demo. The cards stay data: prompt, model, JSON path, if, merge.

**Cookie sessions, no accounts.** I wanted a visitor to open a score and run it without signing up. The draft lives on an anonymous cookie. A share link is a long random slug, read-only.

**SSE for the run.** The interesting part is watching a card fill in. Server-sent events are enough for that, and they stay simple to inspect in the network tab.

**Demo budget in Postgres.** The public demo uses my key, so each session and IP get a small hourly cap. A pasted key raises the cap and never gets stored.

**Local models.** If `OPENAI_BASE_URL` is set, the server talks Chat Completions. That is what llama.cpp and most local gateways actually speak.

**Left unfinished on purpose.** The canvas is awkward on a phone. The UI is English only. There is no undo stack yet.
