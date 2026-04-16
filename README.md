# Product AI Assistant

A small **Next.js** app that helps people ask product-building questions while you iterate on a fictional commerce platform (**Chica**). Each answer is generated with **OpenRouter**, then **graded and reviewed** (with at most **one** automatic revision). Everything is stored in **PostgreSQL** via **Prisma**.

## Features

- **Chat UI** at `/chat` — question in, answer out, status badge (approved, needs revision, pending review, etc.).
- **Persistence** — conversations, messages, and evaluation payloads in Postgres.
- **Pipeline** — answer model → grader (JSON scores) → reviewer (JSON decision) → optional single revision.
- **Evaluator switch** — `EVALUATOR_PROVIDER=multi` (default) or `braintrust` (same OpenRouter eval + **Braintrust** logging). LangSmith / single-model paths are stubs.
- **Eval dataset** — curated **Chica** questions for manual or scripted testing: [`evals/product-assistant-eval-set.json`](evals/product-assistant-eval-set.json).

## Stack

- Next.js (App Router), TypeScript, Tailwind CSS  
- PostgreSQL + Prisma ORM  
- OpenRouter for LLM calls  
- Optional [Braintrust](https://www.braintrust.dev/) SDK for eval logging  

## Prerequisites

- Node.js 20+ recommended  
- A PostgreSQL database (e.g. [Neon](https://neon.tech/))  
- An [OpenRouter](https://openrouter.ai/) API key  

## Setup

1. **Clone and install**

   ```bash
   npm install
   ```

2. **Environment**

   Copy [`.env.example`](.env.example) to **`.env.local`** and fill in at least:

   - `DATABASE_URL` — Postgres connection string  
   - `OPENROUTER_API_KEY` — from OpenRouter  

   Optional:

   - `EVALUATOR_PROVIDER=braintrust` and `BRAINTRUST_API_KEY` — log evals to Braintrust ([docs](https://www.braintrust.dev/docs))  
   - `BRAINTRUST_PROJECT_NAME` — defaults to `Product AI Assistant`  
   - `OPENROUTER_*_MODELS` — comma-separated model ids (see `.env.example`)

3. **Database schema**

   From the project root (loads `.env.local` via `dotenv-cli`):

   ```bash
   npm run db:push
   ```

   For migration-based workflows:

   ```bash
   npm run db:migrate
   ```

4. **Run locally**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000/chat](http://localhost:3000/chat).

## Scripts

| Command | Purpose |
|--------|---------|
| `npm run dev` | Development server |
| `npm run build` | `prisma generate` + production Next build |
| `npm run start` | Run production build |
| `npm run lint` | ESLint |
| `npm run db:push` | Push Prisma schema to DB (uses `.env.local`) |
| `npm run db:migrate` | Create/apply migrations (uses `.env.local`) |

## API routes

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/ask` | Body: `{ "question": string, "conversationId"?: uuid }` — runs pipeline, returns answer + status + evaluation |
| `GET` | `/api/history` | Optional `?conversationId=` — lists conversations and messages |
| `GET` | `/api/metrics` | Aggregate evaluation scores from the DB |

## Project layout (high level)

- `app/` — pages and API routes  
- `components/` — `ChatWindow`, `AskBox`, `MessageList`  
- `lib/` — `openrouter`, `pipeline`, `evaluator`, `prompts`, `retry`, `db`, optional `braintrustLog`  
- `prisma/` — schema and migrations  
- `types/` — Zod-backed evaluation shapes  
- `evals/` — **Chica** eval question set (JSON)  

## Testing the Chica eval set

The file [`evals/product-assistant-eval-set.json`](evals/product-assistant-eval-set.json) is **not** auto-run by the server. To use it:

1. Open the JSON and copy any `question` into `/chat`, or  
2. Add a small script or UI later to batch-submit (not included by default).

## Security notes

- **Never commit** `.env` or `.env.local` (they are gitignored).  
- Rotate keys if they were ever pasted into chat, tickets, or screenshots.  
- `/api/history` returns **all** conversations — fine for local demos; add auth or per-user scoping before real multi-tenant use.

## What’s left (optional next steps)

- **Deploy** — Vercel (or similar): set env vars, run migrations against prod DB.  
- **Auth / sessions** — so each user only sees their own history.  
- **Rate limits** — protect `POST /api/ask` from abuse and runaway OpenRouter cost.  
- **Eval runner** — script or page that posts every row from `evals/product-assistant-eval-set.json` and summarizes results.  
- **LangSmith** — replace stub evaluator with real integration if you standardize on LangChain.  
- **CI** — GitHub Action: `npm run lint` + `npm run build` on every push.

---

*Chica is a fictional classroom platform name used for eval prompts and demos.*
