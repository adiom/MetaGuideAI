# MetaGuide AI

[![License: ISC](https://img.shields.io/badge/license-ISC-blue.svg)](package.json)
[![Node.js >= 20.9.0](https://img.shields.io/badge/node-%3E%3D20.9.0-brightgreen.svg)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](tsconfig.json)
[![Mastra](https://img.shields.io/badge/built%20with-Mastra-000000.svg)](package.json)

MetaGuide is a Mastra-based AI agent and workflow project created on Replit. Its wired entry point is a Telegram bot: incoming Telegram webhook messages are passed through a Mastra/Inngest workflow to the MetaGuide agent, and the agent's reply is sent back to the originating Telegram chat.

## Repository status

This repository contains the source at its initial public history snapshot. It has no automated test suite; `npm test` is the npm placeholder that exits with an error. The `LICENSE` file is not present in the tree, although `package.json` declares `"license": "ISC"` and `"author": ""`. Git history records the commits under the author `canflymag`.

## Architecture

- **Mastra application** (`src/mastra/index.ts`): registers one agent (`metaGuideAgent`), one workflow (`metaGuideWorkflow`), an empty MCP server (`allTools`), PostgreSQL-backed shared storage, structured logging, the Inngest API route at `/api/inngest`, and the Telegram trigger route. Sanity checks enforce at most one agent and one workflow in the UI.
- **MetaGuide agent** (`src/mastra/agents/metaGuideAgent.ts`): uses OpenRouter with the model `deepseek/deepseek-r1-distill-llama-70b:free`. Its instructions are written in Russian and describe a general-purpose companion that responds in the user's language and supports four prompt modes: `/work`, `/study`, `/life`, and `/fun`. Memory is configured with a generated thread title and the last 20 messages, persisted through shared PostgreSQL storage. Its `tools` map is currently empty.
- **Telegram trigger** (`src/triggers/telegramTriggers.ts`): exposes a `POST` webhook at `/webhooks/telegram/action`. It reads `message.from.username`, `message.text`, and `message.chat.id` from the Telegram payload and invokes the registered handler.
- **Workflow** (`src/mastra/workflows/metaGuideWorkflow.ts`): `metaGuide-workflow` has two steps. `use-agent` calls `metaGuideAgent.generate()` with `resourceId: "telegram-bot"` and thread ID `telegram/<chatId-or-username>`. `send-reply` sends the response to the Telegram Bot API with HTML parse mode and returns `sent: boolean`.
- **Inngest integration** (`src/mastra/inngest/`): initializes Mastra workflow helpers with Inngest, wraps workflow retry attempts (default 3), registers API routes and cron helpers, and serves workflows through `/api/inngest`.
- **Storage** (`src/mastra/storage/index.ts`): a single `PostgresStore` using `DATABASE_URL`, falling back to `postgresql://localhost:5432/mastra`.
- **Slack trigger code** (`src/triggers/slackTriggers.ts`): implements Slack webhook handling, duplicate-event tracking, reactions, a `test:ping` bot check, and a `/test/slack` SSE diagnostics endpoint. This module is present in the repository but is **not** imported or registered in `src/mastra/index.ts`.
- **Reference documentation** (`docs-mastra.md`): a large vendored Mastra "Dynamic Agents" documentation page with an `[EN] Source: https://mastra.ai/en/docs/agents/dynamic-agents` line. It is reference material, not an application module.

## Requirements

- Node.js `>=20.9.0` (declared in `package.json`; `.replit` also specifies `nodejs-22`).
- `npm` and the committed `package-lock.json`.
- Access to the external services the runtime is configured to call: OpenRouter, Telegram Bot API, PostgreSQL, and Inngest (local dev server or configured production service).

## Environment variables

No secrets are stored in the repository. The code reads:

| Variable | Used by | Purpose |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | `metaGuideAgent.ts` | OpenRouter API key. |
| `TELEGRAM_BOT_TOKEN` | `telegramTriggers.ts`, `metaGuideWorkflow.ts` | Telegram bot token; a warning is logged at startup if unset, and reply sending is skipped if unset. |
| `DATABASE_URL` | `storage/index.ts`, `scripts/inngest.sh` | PostgreSQL connection string; falls back to `postgresql://localhost:5432/mastra`. |
| `NODE_ENV` | `mastra/index.ts`, `inngest/client.ts`, `inngest/index.ts` | Selects development vs production logging/Inngest configuration and production serve host behavior. |
| `REPLIT_DOMAINS` | `inngest/index.ts` | In production, sets the Inngest `serveHost` to `https://<first-domain>`. |
| `REPLIT_CONNECTORS_HOSTNAME`, `REPLIT_IDENTITY`, `WEB_REPL_RENEWAL` | `slackTriggers.ts` | Replit connector authentication for the unregistered Slack trigger module. |

## Scripts

| Script | Command | Notes |
| --- | --- | --- |
| `npm run dev` | `mastra dev` | Starts the Mastra development server (configured for port `5000`). |
| `npm run build` | `mastra build` | Builds the Mastra application. `.replit` invokes `scripts/build.sh`, which runs `mastra build` and writes `.mastra/output`. |
| `npm run check` | `tsc` | Type-checks with `noEmit: true`. |
| `npm run check:format` | `prettier --check '**/*.ts'` | Checks TypeScript formatting. |
| `npm run format` | `prettier --write '**/*.ts'` | Formats TypeScript files in place. |
| `npm test` | placeholder | Exits with `Error: no test specified`. |

The Replit workflow configuration starts `mastra dev` and `scripts/inngest.sh`. The latter launches `inngest-cli dev` on `127.0.0.1:3000`, forwarding to `http://localhost:5000/api/inngest`, and writes a local Inngest config file if one does not exist.

## Getting started

1. Install dependencies with `npm ci` (not run as part of this documentation update).
2. Provide the required environment variables (`OPENROUTER_API_KEY`, `TELEGRAM_BOT_TOKEN`, and `DATABASE_URL` for your PostgreSQL instance).
3. Start the Mastra development server with `npm run dev` and, if you need local Inngest workflow execution, start `scripts/inngest.sh` in a separate process.
4. Configure Telegram to send updates to the `/webhooks/telegram/action` endpoint of the running server. No Telegram webhook registration or polling loop is implemented in this repository; the endpoint only consumes incoming payloads.

## Deployment notes

The `.replit` deployment configuration uses `scripts/build.sh` and runs `node index.mjs` from `.mastra/output` with `NODE_ENV=production` on Cloud Run. Production behavior differs from development in Inngest configuration and the derived serve host; no deployment or CI status badge is shown because no CI workflow is tracked in this repository.

## History and authorship

Tracked history consists of three commits by `canflymag`:

1. `aa30304` — Initial commit.
2. `554e8a8` — Add dynamic agents that adapt to user needs and context (adds the Mastra/Replit skeleton, triggers, storage, and vendored `docs-mastra.md`).
3. `13237d3` — Integrate MetaGuide AI bot with Telegram via OpenRouter.AI (adds the MetaGuide agent, Telegram-backed workflow, and trigger registration).

Commits include Replit author/session/checkpoint metadata. See `git log` for full details. The repository declares the ISC license in `package.json`; preserve existing authorship and licensing information when contributing.
