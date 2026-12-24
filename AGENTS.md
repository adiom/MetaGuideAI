# AGENTS.md

Guidance for coding agents working in this repository.

## Scope and ground rules

- This is a small Mastra TypeScript project whose wired runtime is a Telegram bot backed by OpenRouter, Inngest, and PostgreSQL.
- Only change source when the user asks for source changes. Documentation-only tasks should update `README.md`, `AGENTS.md`, and `PLAN.md` without touching source, configuration, lockfiles, or vendored documentation.
- Do not commit secrets, install dependencies, run builds, or claim commands/features work unless you verified them. There are no secrets in the tracked tree.
- Preserve authorship, commit history, license declarations, and existing substantive documentation. Do not rewrite or delete `docs-mastra.md`; it is a large vendored Mastra reference page.
- Do not invent integrations, tests, CI workflows, or deployment behavior. In particular, `src/triggers/slackTriggers.ts` exists but is not registered in `src/mastra/index.ts`, and `npm test` is a failing placeholder.

## Repository map

- `src/mastra/index.ts` — Mastra instance, logger, middleware, Inngest route, Telegram trigger registration, and the one-agent/one-workflow sanity checks. Recorded in the UI as the project entry point.
- `src/mastra/agents/metaGuideAgent.ts` — OpenRouter-backed MetaGuide agent with Russian instructions, `/work`, `/study`, `/life`, `/fun` prompt modes, `deepseek/deepseek-r1-distill-llama-70b:free`, and shared PostgreSQL memory.
- `src/mastra/workflows/metaGuideWorkflow.ts` — Two-step workflow: `use-agent` calls the agent, `send-reply` posts the reply to Telegram.
- `src/mastra/inngest/` — Inngest client and Mastra/Inngest route/workflow/cron helpers. Development uses localhost:3000; production uses Replit-oriented IDs and optional `REPLIT_DOMAINS`.
- `src/mastra/storage/index.ts` — Shared `PostgresStore` using `DATABASE_URL` with a localhost fallback.
- `src/triggers/telegramTriggers.ts` — Telegram webhook handler at `/webhooks/telegram/action`.
- `src/triggers/slackTriggers.ts` — Slack webhook and SSE diagnostics code, present but not wired into the Mastra server.
- `scripts/build.sh`, `scripts/inngest.sh` — Replit build and local Inngest launcher.
- `.replit`, `package.json`, `package-lock.json`, `tsconfig.json` — Runtime configuration and dependency metadata.
- `docs-mastra.md` — Vendored Mastra dynamic-agents documentation; reference only.

## Commands

From `package.json`:

- `npm run dev` — `mastra dev`
- `npm run build` — `mastra build`
- `npm run check` — `tsc` (type-check, no emit)
- `npm run check:format` — Prettier check for `**/*.ts`
- `npm run format` — Prettier write for `**/*.ts`
- `npm test` — placeholder that exits with an error; do not present it as a passing suite

`.replit` describes a Replit "Project" workflow that starts `mastra dev` and `scripts/inngest.sh`. Only run these commands when requested and appropriate; this repository snapshot has no CI.

## Conventions and constraints

- TypeScript ESM (`"type": "module"`), strict mode, target ES2022, module ES2022, module resolution `bundler`, `noEmit: true`.
- Node.js `>=20.9.0` per `package.json`; `.replit` uses `nodejs-22`.
- Environment variables: `OPENROUTER_API_KEY`, `TELEGRAM_BOT_TOKEN`, `DATABASE_URL`, `NODE_ENV`, `REPLIT_DOMAINS`; Slack connector variables `REPLIT_CONNECTORS_HOSTNAME`, `REPLIT_IDENTITY`, `WEB_REPL_RENEWAL` are only referenced by the unregistered Slack module.
- The agent prompt is in Russian and instructs responses in the user's language. Keep prompt/behavior changes consistent with that intent if asked to edit it.
- Mastra sanity checks intentionally fail if more than one agent or one workflow is registered. Do not remove them without an explicit request.
- Production logging uses a custom Pino `MastraLogger`; development uses `PinoLogger`.
- Workflow execution currently uses `resourceId: "telegram-bot"` and per-chat thread IDs `telegram/<chatId-or-userName>`. Be careful not to claim durable per-user resource isolation.
- The Telegram webhook does not implement signature verification or webhook registration; the Slack module similarly relies on Replit connector token retrieval and lacks request-signature verification.
- `scripts/inngest.sh` writes `.config/inngest/inngest.yaml` when absent; its branch naming is counterintuitive (`postgres-uri` when `DATABASE_URL` is empty, `sqlite-dir` otherwise). Treat current behavior as existing implementation unless asked to fix it.
- `LICENSE` is not tracked; `package.json` declares ISC and an empty author. Historical commits are authored by `canflymag` with Replit metadata.

## Workflow for agents

1. Read `README.md`, this file, and the relevant tracked source before proposing changes.
2. Check `git status` and `git log` to understand existing/user work. Never discard unrelated changes.
3. For documentation-only tasks, write in English unless the user requests another language, keep badges truthful (no CI/build/test badges without corresponding tracked checks), and record planned work in `PLAN.md` rather than claiming it is implemented.
4. Do not modify `docs-mastra.md`, `package-lock.json`, or source unless the task explicitly requires it.
5. If running checks is requested, report actual results; do not fabricate verification.

## Known gaps

See `PLAN.md` for a grounded, non-binding list of potential follow-up work.
