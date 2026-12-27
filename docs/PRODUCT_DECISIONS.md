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

Admins review client payments, process refunds and approve expert withdrawal requests manually. These are planned requirements. Previews use simulated transactions only.

| Stage | Who acts | Result |
| --- | --- | --- |
| Client payment | Client submits a payment for review. An admin verifies it and approves or rejects it. | Keep it pending until reviewed. Only approval confirms payment. Show the reason for rejection and allow correction. |
| Expert earnings | The consultation is completed. | Apply the configured commission, initially 10%. Track pending, available and disputed amounts separately. |
| Expert withdrawal | Expert requests an amount from available earnings. An admin approves or rejects the request. | Reserve the amount once. Rejection releases it and records a reason. Approval authorizes manual payment. |
| Payout confirmation | Admin records the completed transfer and its reference. | Mark the withdrawal paid only after the transfer is confirmed. Approval alone never moves money. |

**Admin configuration.** Only admins manage supported methods, payment instructions, evidence requirements, review settings, commission, cancellation and refund rules, dispute holds, withdrawal limits, fees and payout schedules. Keep a history of decisions and configuration changes with actor, time and reason. Preserve the terms applied to each booking.

**Later automation.** Keep provider-based payment confirmation and automatic payouts independently disabled. Prepare manual and provider workflows to use the same transaction records and eligibility checks. When enabled, scheduled payouts must exclude disputed, reserved and paid amounts. A retry must never pay twice. Admins must be able to pause automation and continue manual review. Choose and test providers before enabling live integrations.

## Cancellations, refunds and disputes

These are the agreed defaults for scheduled consultations. The current API still blocks client cancellation and rescheduling with less than 24 hours' notice. The late-change rules, refunds, wallet and disputes below still need implementation.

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

Choose the first formats before building checkout. Existing booking messages do not yet provide paid live chat or asynchronous question services.

## Suggested next work

1. Configure the six launch categories. Confirm acceptable identity evidence, the first consultation formats and withdrawal limits.
2. Test one complete expert application, review, resubmission, approval and suspension in dev. Check visibility and booking permissions at each step.
3. Improve discovery and profiles with languages, services, prices, availability and verified claims. Check booking, rescheduling, cancellation and messaging on desktop and mobile.
4. Build manual payment review, commission accounting, refund choices, wallet credits, disputes and expert withdrawals. Test approvals, rejections and retries with simulated funds. Add optional promotions, consultation delivery, reminders and reviews in stages. Defer automated payouts, gateway integration and subscriptions.
