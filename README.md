# Laxiriir Expert

Laxiriir Expert connects Somalis in Somalia and the diaspora with professionals for consultations.

## Product Vision

Clients can discover experts, check availability and manage bookings in the test environment. The public preview is read-only. Planned services include video, voice, chat, written advice, document reviews, group sessions and mentorship.

See [Product decisions](docs/PRODUCT_DECISIONS.md) for expert verification, the 10% launch commission, optional promotions and open questions. Check [production readiness](docs/PRODUCTION_READINESS_CHECKLIST.md) for what is implemented.

## User Roles

- `Admin`: platform oversight, user management, payments, analytics
- `Expert`: professionals offering consultations
- `Client`: users booking and attending consultations

## Current and planned features

### Booking and Scheduling

- Browse experts by category and expertise
- View expert availability in calendar form
- Select time slots and book appointments
- Reschedule or cancel appointments

### Video consultations (planned)

- Generate secure meeting links automatically
- Join embedded video sessions inside the platform
- Avoid dependency on third-party meeting apps

### Payments and reminders (planned)

- Admin approval or rejection of client payments and expert withdrawal requests
- Client choice of original-method refunds or wallet credit, processed manually by admins under the [cancellation and dispute policy](docs/PRODUCT_DECISIONS.md#cancellations-refunds-and-disputes)
- Separately enabled payment integrations and automatic payouts in a later phase
- Optional sponsored placements at launch, with subscriptions disabled until a later phase
- Automated reminders through email, SMS, or in-app notifications

### Tracking and History

- Appointment history and consultation records
- Ratings and reviews
- Post-session summaries

## Optional AI Features

- AI recommendations for matching clients with the right expert
- Session summarization after meetings
- AI chat assistant for FAQs and session preparation
- Predictive scheduling to reduce no-shows and empty calendar gaps

## Repository Structure

- `apps/api-ts`: Fastify and TypeScript API with Better Auth and Drizzle
- `apps/web`: TanStack Start React frontend with Router, Query, Form, shadcn/ui, and Tailwind CSS v4
- `apps/mobile`: Expo / React Native client
- `packages/contracts`: shared Zod request/response schemas and inferred types
- `packages/api-client`: shared typed HTTP clients and URL helpers
- `packages/env`: shared environment parsing and defaults
- `packages/config/typescript`: shared TypeScript configuration

## Monorepo Tooling

- Package manager: `pnpm`
- Task runner: `turbo`
- Formatter and linter: `biome`
- Minimum Node.js: `22.18`

Detailed production planning lives in `PRODUCTION.md`.

Current project status and move instructions live in
[`docs/PROJECT_HANDOFF.md`](./docs/PROJECT_HANDOFF.md).

The active API replacement plan and completed milestones live in
[`docs/API_TYPESCRIPT_MIGRATION.md`](./docs/API_TYPESCRIPT_MIGRATION.md).

## Local Development

Install dependencies from the repository root:

```bash
pnpm install
```

Run all apps:

```bash
pnpm dev
```

Run checks:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm check
```

Run a single app:

```bash
pnpm turbo run dev --filter=web
pnpm turbo run dev --filter=mobile
pnpm turbo run dev --filter=api-ts
```

## Environment

The API defaults to port `8081`.

Create local env files from the examples:

```bash
apps/api-ts/.env.example
apps/web/.env.example
apps/mobile/.env.example
```

Current variables:

- `PORT`
- `DATABASE_URL`
- `VITE_API_BASE_URL`
- `EXPO_PUBLIC_API_BASE_URL`

## Production Plan

Recommended production topology for the current stack:

- `apps/api-ts`: deploy as a Node.js service on a container or VM platform behind HTTPS
- `apps/web`: deploy the TanStack Start server output separately and point it at the API through `VITE_API_BASE_URL`
- `apps/mobile`: use Expo EAS for development builds, preview builds, and store-ready production builds
- Video: start with a managed provider such as LiveKit Cloud instead of self-hosting WebRTC on day one
- Database: PostgreSQL
- Async jobs: queue and worker process for reminders, webhook retries, summaries, and notifications
- Notifications: email plus SMS provider
- Payments: provider with support for deposits, full payments, subscriptions, and webhooks

Suggested production services by responsibility:

- API hosting: Fly.io, Railway, Render, or another container-capable host
- Web hosting: Node host compatible with the TanStack Start server output
- Database: managed PostgreSQL
- Object storage: S3-compatible storage
- Video: LiveKit Cloud
- Email: Resend, Postmark, or equivalent
- SMS: Twilio or equivalent
- Monitoring: error tracking plus structured logs

## Mobile Release Path

The mobile app is now configured to prefer development builds over Expo Go.

- `pnpm turbo run dev --filter=mobile` starts Expo with `--dev-client`
- `apps/mobile/eas.json` defines `development`, `preview`, and `production` profiles
- `apps/mobile/app.json` includes a stable app name, slug, scheme, iOS bundle identifier, Android package name, and the `expo-dev-client` plugin

## Monorepo Production Notes

Turborepo task hashing is environment-aware per app:

- web tasks hash `VITE_API_BASE_URL`
- mobile tasks hash `EXPO_PUBLIC_API_BASE_URL`
- API tasks hash its environment files and source inputs

Each app also includes its own `.env*` files in task inputs so cache results stay aligned with environment changes.

## Current Baseline

What already exists:

- Better Auth email-password, verification, recovery, and session integration
- legacy identity reconciliation that preserves historical booking ownership
- role-aware client, expert, and admin route protection
- persisted expert discovery and availability APIs
- expert-managed availability creation, editing, and deletion
- conflict-safe client booking creation and booking history APIs
- client-owned booking cancellation and same-expert rescheduling with a 24-hour policy
- client dashboard, expert directory, availability selection, and session list
- embedded PostgreSQL integration tests and PostgreSQL for development/production
- PostgreSQL schema migration for deployed environments
- GitHub Actions validation for lint, type checks, tests, and builds
- mobile status screen wired to the shared environment and API-client packages
- API integration tests and shared API-client tests
- a Fastify/TypeScript API with Better Auth, Drizzle, OpenAPI, and embedded PostgreSQL tests

What still needs product work:

- payments
- embedded video sessions
- reminders and notifications
- expert-owned booking views and profile editing
- ratings, reviews, and consultation history
- AI-assisted workflows

## Before Moving or Merging

Use [`docs/PROJECT_HANDOFF.md`](./docs/PROJECT_HANDOFF.md) before moving the
repository. Local environment files and secrets are not stored in Git.

Production readiness still depends on these decisions:

- choose the managed PostgreSQL host
- choose payment provider
- choose reminder providers
- choose managed video provider and meeting token flow
- choose hosting providers for web and API

## Next Build Targets

1. Build manual payment review and expert withdrawals before provider integration.
2. Add the managed video provider and authorized session-room access.
3. Add reminder and notification delivery.
