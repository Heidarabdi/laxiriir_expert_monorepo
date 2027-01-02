# Production Plan

This document captures the intended production setup for Laxiriir Expert. It is a planning document, not a final infrastructure contract. Update it whenever a major production decision is confirmed.

## Goal

Follow the [product decisions](docs/PRODUCT_DECISIONS.md) for the initial Somali market, expert verification, consultation formats and pricing. Launch with a configurable 10% commission on completed consultations and optional sponsored placements. Keep subscriptions disabled initially.

The platform needs:

- reliable booking and scheduling
- secure payments
- embedded video sessions
- reminders and notifications
- auditability for appointments and payments
- room to add AI workflows later without reworking the core architecture

## Recommended Production Stack

## Hosting Decision

Default recommendation for the first production deployment:

- API hosting: Render
- Web hosting: Render
- Database: Render PostgreSQL
- Mobile builds and releases: Expo EAS
- Video: LiveKit Cloud

Why this is the default:

- one platform can host the Fastify API, TanStack Start web app, and PostgreSQL with simple private networking
- lower operations overhead than splitting hosting across multiple vendors on day one
- easier staging and production rollout for a small team
- easy to revisit later if scale, compliance, or cost changes

### Applications

- `apps/api-ts`: Fastify API, deployed as the primary backend service
- `apps/web`: TanStack Start frontend, deployed separately and configured to call the API
- `apps/mobile`: Expo app, distributed through EAS and app stores

### Core Services

- API hosting: Render
- Web hosting: Render
- Database: Render PostgreSQL
- Object storage: S3-compatible bucket storage
- Video: LiveKit Cloud
- Payments: Stripe or equivalent provider with subscriptions and webhook support
- Email: Resend, Postmark, or equivalent transactional provider
- SMS: Twilio or equivalent provider
- Monitoring: error tracking plus centralized logs
- Background jobs: queue and worker process for reminders, summaries, webhooks, and retries

## Hosting Alternatives Reviewed

### Render

Best current fit for the default stack.

- good fit for hosting the Fastify API, TanStack Start web app, background jobs, and PostgreSQL together
- simpler initial operations model for staging and production
- better default choice when speed and operational simplicity matter more than low-level infra control

### Fly.io

Good container hosting option, but not my first recommendation for the initial all-in-one production stack.

- strong for containerized Node.js services
- attractive if you want more infrastructure control earlier
- not as simple as Render for starting with API, web, and managed database under one default setup

### Railway

Still a valid alternative, but I would keep it as the backup option.

- easy to get started with
- good developer experience
- less compelling than Render as the default long-term home for this stack

## Architecture Shape

### Backend

The Fastify API should own:

- authorization and application role enforcement
- user, expert, and admin roles
- availability and booking rules
- payment intent and webhook handling
- meeting creation and token generation
- reminders and notification orchestration
- consultation history and audit trails
- AI feature orchestration when added later

### Frontend

The TanStack Start app should own:

- marketing and landing pages
- client dashboard
- expert dashboard
- admin dashboard
- booking and payment flows
- embedded web video experience
- custom UI backed by Better Auth endpoints

### Mobile

The Expo app should initially focus on:

- authentication
- browsing experts
- booking sessions
- reminders
- joining consultations
- appointment history

## Environment Strategy

### API

Expected environment variables:

- `PORT`
- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `TRUSTED_ORIGINS`
- `AUTH_BOOTSTRAP_ADMIN_EMAILS`
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `PAYMENT_SECRET_KEY`
- `PAYMENT_WEBHOOK_SECRET`
- `LIVEKIT_API_KEY`
- `LIVEKIT_API_SECRET`
- `LIVEKIT_URL`
- `EMAIL_API_KEY`
- `SMS_API_KEY`

### Web

Expected environment variables:

- `VITE_API_BASE_URL`
- `VITE_APP_ORIGIN`
- `VITE_LIVEKIT_URL` if the client connects directly to video infrastructure

### Mobile

Expected environment variables:

- `EXPO_PUBLIC_API_BASE_URL`
- `EXPO_PUBLIC_APP_ORIGIN`
- `EXPO_PUBLIC_LIVEKIT_URL` if the mobile app connects directly to video infrastructure

### Deferred Social Login Configuration

Google and other social providers are intentionally deferred. Add them through Better Auth only after provider secrets, callback URLs, and final deployment domains are available.

## Environment Stages

Use at least three environments:

- `development`: local API and local frontend/mobile development
- `staging`: production-like environment for preview, QA, and integration testing
- `production`: customer-facing environment

Rules:

- never use localhost defaults in staging or production
- production secrets must live in the platform secret manager, not in committed files
- staging should mirror production providers where possible

## Video Strategy

Recommended first step:

- use LiveKit Cloud instead of self-hosted media infrastructure

Reason:

- faster time to market
- less operational risk
- easier scaling for multi-region consultation traffic
- simpler monitoring and incident handling

Later review conditions:

- compliance requirements
- cost pressure at scale
- need for custom media topology

## Payment Strategy

Start with [manual payment and withdrawal reviews](docs/PRODUCT_DECISIONS.md). An admin approves or rejects each client payment and each expert withdrawal request separately. Record transfers independently from approvals. Apply the [admin-configurable cancellation and dispute rules](docs/PRODUCT_DECISIONS.md#cancellations-refunds-and-disputes). Admins manually process the client's choice of original-method refund or wallet credit.

Add provider confirmation and scheduled payouts later, each controlled by its own disabled-by-default setting. Use the same transaction history and duplicate-payment safeguards across manual and automatic processing.

Future provider capabilities to evaluate include:

- full payment at booking
- deposit workflows
- package plans
- subscriptions if needed later
- webhook-driven payment state reconciliation
- refund handling

## Scheduling and Reminders

The scheduling system should support:

- expert-managed availability
- booking locks on time slots
- rescheduling rules
- cancellation windows
- timezone-aware booking display

Reminders should be sent:

- at booking confirmation
- before the session start time
- after session completion where summaries or follow-ups are required

Reminder channels:

- email
- SMS
- in-app notifications

## Data Model Priorities

The first production-grade domain model should include:

- users
- experts
- expert profiles
- categories and specialties
- availability blocks
- bookings
- payments
- meeting sessions
- reminders
- reviews

## Security Requirements

- HTTPS everywhere
- signed auth tokens with rotation plan
- role-based authorization
- secure webhook verification
- least-privilege access to infrastructure
- audit logs for critical actions
- encrypted secrets in deployment platforms
- rate limiting on auth, booking, and payment endpoints

## Observability

Minimum production observability should include:

- structured logs for API requests and background jobs
- error reporting for web, mobile, and API
- uptime checks for API and web
- metrics for bookings, payments, and reminder delivery
- alerting for failed payment webhooks and failed meeting creation

## Release Workflow

### Web

- push to staging on merge to the integration branch
- validate env configuration and smoke tests
- promote to production after approval

### Mobile

- `development` EAS profile for internal dev builds
- `preview` EAS profile for QA builds
- `production` EAS profile for store distribution

### API

- deploy with database migration step
- run smoke tests after deploy
- roll back on failed health checks

## Repository Readiness Status

Already in place:

- single monorepo baseline
- app-specific env examples
- environment-aware Turbo hashing
- Expo development-build setup
- shared `packages/contracts` and `packages/api-client` packages
- Better Auth authentication baseline
- persisted expert, availability, and booking models
- PostgreSQL initial schema migration
- API integration tests and web API-client tests
- GitHub Actions validation

Still needed before real production work:

- managed PostgreSQL environment and automated migration execution
- payment integration
- video provider integration
- reminder worker and provider integration
- staging environment
- deployment and release automation

## Decisions To Confirm

The following decisions are still open and should be confirmed before first deployment:

- final Git remote
- production Better Auth secret and trusted origins
- database host and migration tool
- payment provider
- email provider
- SMS provider
- video provider account and token flow
- hosting platform for API
- hosting platform for web
- monitoring and error-tracking provider
