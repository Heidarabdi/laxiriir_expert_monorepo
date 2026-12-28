# Laxiriir Expert product decisions

Use this page for product scope and the [readiness checklist](PRODUCTION_READINESS_CHECKLIST.md) for implementation status. An agreed feature can still be unbuilt.

## Who we serve

Launch for Somalis in Somalia and the diaspora with the six categories below. Add categories as demand and expert supply grow. Global expansion comes later.

Design priorities include Somali and English, mobile usability, low-bandwidth access, clear local appointment times and payment options that work for both audiences. Confirm language coverage and payment providers before launch.

## Business model

| Decision | Initial rule |
| --- | --- |
| Registration | Clients and experts can join for free. |
| Commission | Start at 10% per completed consultation. A $50 consultation gives the platform $5 and the expert $45 before any processing fees or taxes. |
| Promotions | Experts may optionally pay for clearly labeled sponsored placement. Payment never grants approval, verification or an earned ranking. |
| Subscriptions | Keep disabled for launch. Plan names, fees, benefits and discounted commissions remain undecided. |
| Admin controls | Manage categories, verification requirements, commission rates, promotion prices, durations and availability, and later subscription plans and activation without code changes. |

### Payments and withdrawals — agreed rollout

Admins review client payments, process refunds and approve expert withdrawal requests manually. The dev preview supports these workflows with simulated transactions only.

| Stage | Who acts | Result |
| --- | --- | --- |
| Client payment | Client submits a payment for review. An admin verifies it and approves or rejects it. | Keep it pending until reviewed. Only approval confirms payment. Show the reason for rejection and allow correction. |
| Expert earnings | The consultation is completed. | Apply the configured commission, initially 10%. Track pending, available and disputed amounts separately. |
| Expert withdrawal | Expert requests an amount from available earnings. An admin approves or rejects the request. | Reserve the amount once. Rejection releases it and records a reason. Approval authorizes manual payment. |
| Payout confirmation | Admin records the completed transfer and its reference. | Mark the withdrawal paid only after the transfer is confirmed. Approval alone never moves money. |

**Admin configuration.** Only admins manage supported methods, payment instructions, evidence requirements, review settings, commission, cancellation and refund rules, dispute holds, withdrawal limits, fees and payout schedules. Keep a history of decisions and configuration changes with actor, time and reason. Preserve the terms applied to each booking.

**Later automation.** Keep provider-based payment confirmation and automatic payouts independently disabled. Prepare manual and provider workflows to use the same transaction records and eligibility checks. When enabled, scheduled payouts must exclude disputed, reserved and paid amounts. A retry must never pay twice. Admins must be able to pause automation and continue manual review. Choose and test providers before enabling live integrations.

## Cancellations, refunds and disputes

These are the agreed defaults for scheduled consultations. The dev finance preview supports manual refund decisions, wallet credit and disputes for bookings with saved terms. Late rescheduling still needs expert approval support.

### How to split a confirmed payment

| Outcome | Client refund | Expert earnings | Platform commission |
| --- | ---: | ---: | ---: |
| Consultation completed | 0% | 90% | 10% |
| Client cancels at least 24 hours before start | 100% | 0% | 0% |
| Client cancels less than 24 hours before start | 50% | 50% | 0% |
| Client misses the session and expert attended through the grace period | 0% | 100% | 0% |
| Expert cancels or misses the session | 100% | 0% | 0% |

Only completed consultations earn commission. For a $100 late cancellation, the client gets $50 back, the expert earns $50 and the platform keeps $0. Send technical failures and contested attendance to admin review before distributing funds.

### Rescheduling and attendance

- Allow up to two reschedules per booking. At exactly 24 hours before the start or earlier, rescheduling is free. Later requests require expert approval. Keep the original booking until a new time is confirmed.
- Notify both parties of requests, decisions and schedule changes.
- Give both parties a 10-minute grace period from the scheduled start. Record attendance automatically when possible. Refer repeated expert no-shows to an admin for review.

### Client choice and manual refunds

1. Show the client the refundable amount and let them choose **return to the original payment method** or **platform wallet credit** for future bookings. This applies to full and partial refunds.
2. Place the refund in the admin queue with its booking, amount, reason and selected destination. Approval leaves the refund pending until processed.
3. An admin manually returns the funds and records the transfer reference, or posts a wallet credit and records its ledger entry. Confirm only one destination. Failed attempts stay visible for follow-up.
4. Notify the client of completion. Prevent duplicate credits or transfers on retry and cap cumulative refunds at the amount paid. Keep automated refunds off for now.

### Disputes

1. Either party can open a dispute within 48 hours after the scheduled end. Keep the booking's earnings unavailable for withdrawal during this window. An open dispute extends the hold on that booking alone until resolution.
2. Both parties can submit explanations and evidence. An admin reviews the booking, attendance, payment history and supporting evidence.
3. Record a reasoned decision to issue a full or partial refund, release earnings, or provide a free replacement consultation. Warnings or suspension may also be appropriate. Notify both parties.
4. Route any refund through the client-choice process above. Release only the undisputed balance and record the settlement once.

### Admin settings and remaining details

Only admins can configure deadlines, percentages, commission, reschedule limits and approvals, attendance grace periods, dispute windows, earnings holds, refund destinations, processing modes, penalties and suspension thresholds. Show applicable terms before booking. Save the policy version with each booking and audit every change. Prevent conflicting settings such as allocations above 100% or a payout becoming available before the dispute window closes.

Still to define before live payments: completion evidence, processing fees, rounding, simultaneous no-shows, unavailable refund destinations and separate terms for asynchronous work and packages. A weekly schedule for future automatic payouts remains a suggestion.

## Expert verification

Anyone can apply. Start with manual admin review. Only approved, active experts may appear in public search, on a public profile or in promotions, or accept new bookings. Enforce this in the API, including direct links. The development approval shortcut must stay isolated from the public service.

1. **Apply.** Collect the expert's name, profile photo, title, bio, categories, experience, languages and location. Request identity evidence and category-specific proof. LinkedIn and portfolio links can support the application.
2. **Review.** An admin checks identity separately from qualifications and records the evidence reviewed, decision, reason, reviewer and time.
3. **Decide.** Approve, request specific missing information, or reject with a reason. Let the applicant see their status and resubmit requested details.
4. **Maintain.** Admins can suspend an expert. Stop new bookings and remove public visibility immediately. Define how to handle existing appointments and expired credentials before launch.

**Badges** should communicate exactly what was checked. *Identity Verified* means identity was confirmed. *Credentials Verified* means professional qualifications were checked. *Top Expert* is a future performance distinction based on completed work and genuine reviews. Email verification alone grants none of these.

### Launch categories and proposed evidence

The six categories are agreed. Admins can manage their evidence requirements.

| Candidate | Proposed evidence |
| --- | --- |
| Technology and IT | Portfolio or documented work experience |
| Business and entrepreneurship | Relevant professional or business experience |
| Education and careers | Qualifications or relevant experience |
| Finance and accounting | Relevant professional credentials |
| Legal and immigration | Current authorization for the service and jurisdiction |
| Health and wellness | Current professional license where applicable |

Confirm requirements for each regulated service and location before enabling it. Keep identity evidence private, restrict reviewer access, and define storage, retention and deletion rules before collecting real documents. Use synthetic documents only in previews.

A passport is a government-issued ID and is a proposed option alongside a national ID. Decide whether applicants without either can submit other evidence and who can approve exceptions.

## Consultation services

Support multiple formats over time. Each expert should be able to choose which services to offer, describe the deliverable and set a price.

| Format | Details the client needs before booking |
| --- | --- |
| Video, voice and live chat | Duration, time zone and available slots |
| Written questions and document reviews | Submission requirements, reply deadline and expected result |
| Group sessions | Schedule, seat limit and price per participant |
| Mentorship | Number of sessions, package price and validity period |

Launch with one-to-one video, voice and live text chat inside the website. Keep written work, groups and packages for later.

## Consultation room decisions

Clients and experts join from their booking without an external meeting account, link or installation. Fastify on Render checks identity, booking ownership, expert approval, payment where required and the session window. Cloudflare Workers serves the web app. Neon stores booking conversations, attendance, completion, settlement and reviews. Do not record media.

### Preview implementation and evidence

[PR #27](https://github.com/Heidarabdi/laxiriir_expert_monorepo/pull/27) implements direct browser WebRTC with Cloudflare STUN, microphone and camera controls, and a chat that refreshes every four seconds. The preview uses one Render instance for temporary signaling. WebSockets and TURN remain planned.

Two synthetic participants exchanged chat, recorded attendance and confirmed the same booking. Client review became available after the second confirmation. Automated tests cover access, settlement, duplicate prevention and no-show rules. Browser media tracks were present, but we have not verified audible speech or moving remote video on separate devices. Room presence alone cannot prove service quality or resolve a contested absence.

### Next engineering work

1. Add an authenticated WebSocket connection through the Worker to [Fastify on Render](https://render.com/docs/websocket). Check permissions on every subscription, reconnect and action. Deliver messages after saving them in Neon, deduplicate retries, fetch missed messages on reconnect and retain polling as a fallback. Use the channel for signaling, presence, typing indicators and delivery and read receipts. Expire access at cancellation or session end.
2. Keep direct WebRTC for routine calls. Plan Cloudflare TURN fallback for restricted networks. The permanent TURN key stays on Render. Issue [short-lived credentials](https://developers.cloudflare.com/realtime/turn/generate-credentials/) only to authorized participants for the remaining session. Do not log keys, connection descriptions or private messages. Consider relay-only mode for sensitive calls because direct connections may reveal participant IP addresses. If privacy mode cannot relay, offer chat without silently switching to direct media.
3. Add a device check before joining, reconnection after interruption, a connection quality indicator and audio-only fallback for low bandwidth. Keep screen sharing and recording outside launch scope. Revisit an SFU for group sessions and LiveKit for advanced conferencing if needed.
4. Verify a phone and a computer on different networks in the isolated dev preview. Test two-way speech and video, mute, camera controls, denied permissions, network changes, direct and forced relay paths, chat recovery and end-of-session access. Verify earnings and no-shows once per booking. Share results before production approval.

### Free-only constraint

The [Cloudflare TURN FAQ](https://developers.cloudflare.com/realtime/turn/faq/) lists 1,000 GB of free usage and $0.05 per GB above the allowance. Recheck pricing and combined SFU and TURN usage before activation. Estimate capacity from measured relay traffic. A fixed number of calls cannot be guaranteed. Keep TURN disabled until a no-overage mechanism is verified or the owner explicitly approves spending. Usage alerts alone do not cap costs. Use only the non-SPI account.

## MVP finish plan

Three development PRs remain after #30. This plan supersedes older roadmap and handoff suggestions. Keep each change in its assigned PR targeting dev. Add work only if omitting it breaks an existing MVP journey or makes launch unsafe. Record other ideas for after launch.

1. **#31 — Essential functionality.** Finish the existing session summary. After both participants confirm completion, the assigned expert can share a short note. Only the expert and booking client can read it. The client can reach the summary from the booking and inbox. No change to settlement or reviews.
2. **#32 — UI and mobile polish.** Fix layout, accessibility and Somali/English copy gaps on existing pages. Check client, expert and admin flows on phone and desktop. No new workflows.
3. **#33 — Release checks and fixes.** Test sign-in, expert approval, booking, payment approval, calls and chat, completion, summaries, refunds and disputes end to end. Check authorization, dependency security, mobile and desktop. Test real devices on different networks. Fix launch blockers and document remaining limitations.

**Stop after #33.** Freeze feature development. Work through the [launch checklist](PRODUCTION_READINESS_CHECKLIST.md), including domain, email, payment readiness and legal review. Resolve any release blockers before asking for production approval. Keep the public preview read-only, use synthetic data in dev, keep TURN disabled and never promote automatically.

Defer one-click rebooking, review replies, new moderation tools, performance dashboards, expanded dispute tooling, AI summaries, subscriptions and automated payouts until real usage warrants revisiting them. PRs #26–30 already cover manual finance, consultations, reviews, bilingual dashboards, live alerts and scheduling.
