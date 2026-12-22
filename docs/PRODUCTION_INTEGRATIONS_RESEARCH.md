# Production integrations: evidence and proposed direction

Researched: 2026-09-02. Status: proposal, not an implementation or a production-readiness claim.

## Decision in brief

Keep the existing Fastify/TypeScript API, TanStack Start web, Better Auth, Drizzle, and Neon/PostgreSQL. Add bounded production integrations around the booking lifecycle; do not undertake another framework or database migration. Prefer a modular API plus a separately deployed worker over a fleet of new services. These are project recommendations, not universal rules.

Shopify's 2019 engineering account describes choosing a modular monolith with enforced domain boundaries instead of multiplying deployment units. This is historical evidence that a large product does not automatically require microservices, not a claim that our workload matches Shopify's. [Shopify engineering](https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity)

## Current project facts

The local code audit found the following starting points:

- `apps/api-ts/src/consultations/service.ts` creates bookings directly as confirmed. The existing booking schema has no immutable checkout price/currency snapshot, and contracts currently distinguish confirmed/cancelled only.
- Existing auth mail already uses Resend, and logger redaction exists. Extend these capabilities rather than invent parallel mail and logging systems.
- The health endpoint currently establishes liveness, not full readiness or an external uptime guarantee.
- `PRODUCTION.md` contains an older Render Postgres recommendation. The current Neon direction should supersede that assumption; documentation drift is not a reason to migrate the database.
- Existing confirmed bookings must not be retrospectively labeled paid when payments are introduced.

## Payments and booking lifecycle

Pending parent synthesis: provider eligibility, marketplace money movement, atomic temporary slot holds, immutable price snapshots, payment/refund/transfer/payout states, durable webhook inbox/outbox, and reconciliation.

## Video consultations

| Option | Evidence | Assessment for this project |
| --- | --- | --- |
| LiveKit Cloud | Room/participant-scoped JWT grants, server token generation, React/client SDKs, managed project controls. [Tokens](https://docs.livekit.io/home/server/generating-tokens), [production authentication](https://docs.livekit.io/home/concepts/authentication/) | Provisional preference for a consultation experience integrated with our own shadcn page shell. More interface work than a fully embedded meeting widget. |
| Daily | Prebuilt supplies an embeddable call UI; a custom call object is available when more customization is required. Tokens should specify room and expiration. [Prebuilt](https://docs.daily.co/docs/prebuilt), [meeting tokens](https://docs.daily.co/reference/rest-api/meeting-tokens/create-meeting-token) | Strong alternative when quickest reliable video delivery matters more than matching every meeting control to our design. |

Recommended first slice: managed one-to-one calls, camera/microphone controls, device preview, screen sharing, reconnect/error states, and leave/end behavior. Do not add recording, transcription, AI summaries, or claims of end-to-end encryption by default.

Proposed authorization rules:

1. The browser requests access by booking ID from our API; the server derives participant identity and room name rather than trusting client-supplied permissions.
2. Authenticate the user and verify booking participation, valid booking/payment policy, and allowed join window.
3. Issue a short-lived room-scoped token with minimum publish/subscribe grants. Keep provider secrets on the server; do not put tokens into analytics, logs, or shareable URLs.
4. Recheck eligibility whenever issuing another token. Deny canceled bookings and unrelated users, including administrators unless an explicit support-access policy is adopted.
5. End sessions/remove participants explicitly when required. LiveKit documents that token expiry affects initial connection, not existing connections/reconnects; token TTL alone is not a meeting-end timer. Cloud and self-hosted revocation behavior also differ. [Token lifecycle](https://docs.livekit.io/frontends/reference/tokens-grants/)

Before choosing a provider, test Firefox/Chrome/Safari, mobile permissions, reconnects, and real networks in the intended user regions. Verify account limits, regional availability, and usage costs with actual expected participant-minutes; no capacity or price estimate is established here.

## Durable reminders and background jobs

| Option | Evidence | Assessment |
| --- | --- | --- |
| pg-boss | PostgreSQL-backed jobs, delayed start, retries/backoff, cron, and transaction integration. [Project](https://github.com/timgit/pg-boss), [job API](https://github.com/timgit/pg-boss/blob/master/docs/api/jobs.md) | Provisional first choice for our existing Postgres + persistent Node API stack: one worker process, no additional queue datastore. Validate the chosen version and Neon connection/pooling behavior before adopting. |
| BullMQ | Redis is its default and most battle-tested backend; current docs also describe an optional PostgreSQL backend. Redis deployments need deliberate persistence/no-eviction configuration. [Postgres backend](https://docs.bullmq.io/guide/postgresql), [production guidance](https://docs.bullmq.io/guide/going-to-production) | Worth choosing when its queue ecosystem/features justify it. It is inaccurate to say current BullMQ strictly requires Redis. Do not adopt its newer backend without compatibility testing. |
| Inngest | Managed orchestration persists step progress and schedules durable sleeps while application code runs on our compute. [Execution model](https://www.inngest.com/docs/learn/how-functions-are-executed), [sleeps](https://www.inngest.com/docs/features/inngest-functions/steps-workflows/sleeps) | Alternative if deployment is serverless or minimizing worker operations is the priority. Adds a service boundary and vendor-specific workflow model. |

Recommendation assumes we can host a persistent worker. Confirm hosting first. With PostgreSQL polling, measure database activity and compute cost instead of assuming the database will stay idle between bookings.

Proposed delivery design:

- Commit booking changes and a durable outbox event in the same database transaction. An outbox relay enqueues work; delivery duplicates must be safe. Direct transactional queue insertion is another option if the selected library's transaction adapter is validated.
- Put IDs/version numbers in job payloads, not consultation content, credentials, or meeting tokens.
- Use a stable reminder key such as booking + schedule version + reminder type. Read the current booking immediately before sending; skip canceled, rescheduled, or obsolete reminders.
- Retry transient failures with backoff; retain terminal failures for inspection and replay. Track queued, attempted, provider-accepted, delivered, and failed statuses distinctly where provider events permit.
- Use provider idempotency keys where supported and reconciliation for ambiguous outcomes. A worker can crash after an email/payment provider accepts a request but before the completion record is saved; durable jobs do not prove exactly-once external side effects. [BullMQ idempotent jobs](https://docs.bullmq.io/patterns/idempotent-jobs), [Inngest retry guidance](https://www.inngest.com/docs/guides/error-handling)
- On cancellation/rescheduling, invalidate the old reminder version transactionally. Cancellation of a queued job alone cannot reliably stop work that has already started.

## Monitoring and recovery

Recommendation: begin error reporting when the first paid integration is introduced, then complete the operational gate before public launch. Monitoring should help debug payment/video failures during development of those features, not arrive only after them.

- Use Sentry for browser/server error reporting, release/source-map context, and selected traces. Framework-specific guidance exists for [Fastify](https://docs.sentry.io/platforms/javascript/guides/fastify/) and [TanStack Start React](https://docs.sentry.io/platforms/javascript/guides/tanstackstart-react/). Verify exact package/ESM initialization against our installed versions during implementation.
- OpenTelemetry supplies portable traces/metrics/log instrumentation, not the storage or monitoring dashboard itself. Use one coordinated instrumentation setup to avoid duplicate spans. [OpenTelemetry overview](https://opentelemetry.io/docs/what-is-opentelemetry/)
- Preserve structured server logs with request, booking, job, and provider-event correlation IDs. Keep passwords, auth cookies, tokens, payment details, and consultation content out of telemetry. Disable session replay initially pending privacy review.
- Add external uptime probes, bounded readiness checks, worker heartbeats, and alerts for failed webhooks, old outbox entries, reminder backlog, elevated errors, and video join failures. Each alert needs an owner and a short recovery procedure.
- Choose recovery objectives, configure Neon's actual restore history window, and test restoring to an isolated database. Keep encrypted exports with access/retention controls when the agreed recovery plan needs independent copies. Neon supports point-in-time restore and traditional `pg_dump`/`pg_restore` workflows. [Neon backups](https://neon.com/docs/manage/backups)
- During a restore drill, do not run outbound workers from the restored copy. Reconcile provider state before resuming payments/reminders after a real restore: restoring database history cannot undo money movement or sent email.

## Delivery gates

- [ ] Confirm operating business country, expert payout countries, currency/payment methods, hosting, cancellation policy, and expected usage.
- [ ] Define and test booking/payment state transitions, concurrency rules, webhook inbox/outbox, and recovery/reconciliation behavior.
- [ ] Ship one sandbox checkout-to-booking flow with failure/retry tests and error monitoring.
- [ ] Add restricted video access and two-party browser/network verification.
- [ ] Add durable reminders, cancellation/reschedule invalidation, retry/replay visibility, and verified sending-domain configuration.
- [ ] Exercise a full staging journey: checkout, confirmation, reminder, join, reschedule/cancel, refund, and any payout path.
- [ ] Complete production configuration, restore drill, alerts, accessibility/responsive checks, rate limiting, and removal of unsupported marketing claims.

## Limitations and authority

This is public-document research plus a bounded code inspection, not a load test, provider account-eligibility approval, compliance assessment, or implementation. No provider accounts, paid API calls, installs, database changes, or deployments were performed. Exact service costs, account entitlements, regions, quotas, and SDK compatibility remain to be checked before implementation. DeepAPI was unavailable; official sources were read through the available web tool, with public HTTP reads for pages its Markdown parser could not open.
