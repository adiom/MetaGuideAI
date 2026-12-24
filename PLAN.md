# PLAN.md

This document records potential follow-up work for MetaGuide AI. Nothing below is implemented unless noted in the source; it is a planning aid, not a claim of current functionality. Priorities are suggestions and should be confirmed with the maintainer before implementation.

## Current baseline (verified from tracked source)

- Mastra app with one agent (`metaGuideAgent`, OpenRouter `deepseek/deepseek-r1-distill-llama-70b:free`) and one workflow (`metaGuide-workflow`).
- Telegram webhook at `/webhooks/telegram/action` runs the workflow: `use-agent` generates a reply, `send-reply` posts to Telegram's `sendMessage` API with HTML parse mode.
- Memory uses shared PostgreSQL storage (`PostgresStore`) with thread titles enabled and the last 20 messages.
- Inngest integration serves workflows at `/api/inngest`; development client targets `http://localhost:3000`.
- Slack trigger/diagnostic code exists in `src/triggers/slackTriggers.ts` but is not registered in `src/mastra/index.ts`.
- `npm test` is a placeholder that exits with an error. No CI configuration or `LICENSE` file is tracked. `package.json` declares ISC and an empty author. `docs-mastra.md` is vendored reference documentation.

## Near-term hardening

1. **Tests and checks**
   - Add unit tests for workflow steps (mock agent generation and Telegram `fetch`) and webhook payload parsing.
   - Add a test for `scripts/inngest.sh` config selection and clarify the inverted `DATABASE_URL` branch naming.
   - Introduce a CI workflow only if the maintainer chooses a platform; do not add a README CI badge before checks exist and pass.

2. **Telegram webhook reliability and security**
   - Verify Telegram webhook secret tokens if configured, and validate payload shape instead of assuming `payload.message.from.username` and `payload.message.text` exist.
   - Handle non-text updates, missing chat IDs, and Telegram API failures with retries or clear error reporting.
   - Document webhook registration/polling externally; the repository currently only exposes the receiving endpoint.
   - Consider `parse_mode: "HTML"` escaping/invalid-markup handling because model output is sent directly as HTML; a failed Telegram response currently yields `{ sent: false }` without retry.

3. **Conversation memory correctness**
   - Review `resourceId: "telegram-bot"` combined with `threadId: telegram/<chatId-or-userName>`. Confirm whether a per-chat or per-user resource ID is desired and ensure old/empty chat IDs do not collapse conversations unexpectedly.
   - Consider passing agent response metadata and logging truncation/sizes rather than full payloads if logs may contain user content.

4. **Configuration and secrets**
   - Document all required environment variables and provide a checked-in example file containing placeholders only (never real secrets).
   - Validate required environment variables at startup (for example, fail fast when `OPENROUTER_API_KEY` is missing) rather than relying on downstream failures.
   - Review development vs production Inngest IDs and `REPLIT_DOMAINS` handling for portability beyond Replit.

## Slack integration decision

- Decide whether `src/triggers/slackTriggers.ts` should be wired into `src/mastra/index.ts` or removed/archived.
- If kept, add request-signature verification, register it intentionally, and document the Replit connector variables it expects. Until then, README and AGENTS.md must continue to state that it is unregistered.
- The `/test/slack` SSE endpoint performs live Slack calls and sleeps between polls; document or guard it appropriately before exposing broadly.

## Agent behavior and product documentation

- Keep the Russian system prompt and user-language adaptation behavior intact unless product requirements change.
- Clarify which of the `/work`, `/study`, `/life`, and `/fun` modes are implemented purely via prompt instructions (they currently are; there is no separate mode-routing code).
- If tools or MCP integrations are added later, register them deliberately; the current MCP server `allTools` exposes an empty tool map and the agent's `tools` map is empty.
- Document the actual user-visible response format and limitations without overstating capabilities.

## Documentation and repository hygiene

- Confirm the intended license text and add a `LICENSE` file only with maintainer approval; `package.json` currently declares ISC with an empty author field.
- Keep `README.md` badges limited to verifiable facts (license declaration, Node version, TypeScript, Mastra dependency) until real CI/test badges can be supported.
- Preserve `docs-mastra.md` as vendored reference material; if it needs updating, treat it as a separate, explicit change rather than mixing it into application edits.
- Add a short architecture/runbook section if deployment and Telegram setup details become stable.

## Out of scope for a documentation-only change

- No source edits, dependency installs, builds, secret creation, or claims of new functionality.
- Do not modify `.replit`, `package.json`, `package-lock.json`, `tsconfig.json`, `scripts/`, `src/`, or `docs-mastra.md` during documentation-only maintenance.
