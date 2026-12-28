import { randomUUID } from "node:crypto";
import {
	commandSchema,
	defaults,
	type Entry,
	type Session,
	titles,
} from "@repo/contracts/finance";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { changed } from "../../../../alerts.ts";
import {
	availabilitySlots,
	bookings,
	experts,
} from "../../../../db/consultation-schema.ts";
import { notifications } from "../../../../db/engagement-schema.ts";
import { financeEntries } from "../../../../db/finance-schema.ts";
import type { AppDatabase } from "../../../../db/postgres.ts";
import { summarize } from "../../../../finance.ts";
import { currentPolicy } from "../../../../marketplace.ts";
import type { AuthenticatedUser } from "../../../../plugins/auth.ts";

async function view(
	db: Pick<AppDatabase, "select">,
	actor: AuthenticatedUser,
	now: number,
) {
	const { policy } = await currentPolicy(db);
	const sessions: Session[] = [];
	const records = await db
		.select({ b: bookings, name: experts.displayName })
		.from(bookings)
		.innerJoin(experts, eq(experts.id, bookings.expertId))
		.orderBy(asc(bookings.startsAt));
	for (const { b, name } of records) {
		if (!b.terms) continue;
		sessions.push({
			account: b.id,
			attendance: b.room?.attendance,
			client: b.clientUserId,
			expert: b.expertId,
			name: name + " · " + b.terms.service.name,
			price: b.terms.service.priceCents,
			policy: b.terms.policy,
			start: +b.startsAt,
			end: +b.endsAt,
			cancelled: b.status === "cancelled",
		});
	}
	const entries = await db
		.select()
		.from(financeEntries)
		.orderBy(asc(financeEntries.id));
	const rows = entries.map(({ id, account, actor, entry, createdAt }) => ({
		id,
		account,
		actor,
		entry,
		createdAt: createdAt.toISOString(),
	}));
	return {
		sessions,
		summary: summarize(
			sessions,
			rows,
			actor.role,
			actor.id,
			policy.finance,
			now,
		),
	};
}
const finance: FastifyPluginAsyncZod = async (server) => {
	const db = server.database;
	if (!db || !("requireSession" in server)) return;
	server.get("/terms", async (req, reply) => {
		if (!(await server.requireSession(req, reply, { requireVerified: true })))
			return;
		const { policy, revision } = await currentPolicy(db);
		const { categories: _categories, ...terms } = policy;
		return { terms, revision };
	});
	server.get("/finance", async (req, reply) => {
		const actor = await server.requireSession(req, reply, {
			requireVerified: true,
		});
		if (!actor) return;
		reply.header("Cache-Control", "private, no-store");
		return (await view(db, actor, Date.now())).summary;
	});
	server.post(
		"/finance",
		{ schema: { body: commandSchema } },
		async (req, reply) => {
			const actor = await server.requireSession(req, reply, {
				requireVerified: true,
			});
			if (!actor) return;
			const cmd = req.body;
			const a = cmd.action;
			const conflict = () =>
				server.httpErrors.conflict(
					"Action unavailable or already recorded. Refresh and check the latest status.",
				);
			const invalid = (s: string) => server.httpErrors.badRequest(s);
			const notify: string[] = [];
			const result = await db.transaction(async (tx) => {
				// Serialize balance checks and postings for the manual review queue.
				await tx.execute(sql`select pg_advisory_xact_lock(987125)`);
				const [booking] = await tx
					.select()
					.from(bookings)
					.where(eq(bookings.id, cmd.account))
					.for("update");
				const now = Date.now();
				const { sessions, summary } = await view(tx, actor, now);
				const item = summary.items.find((i) => i.account === cmd.account);
				const session = sessions.find((b) => b.account === cmd.account);
				const rules = summary.rules;
				let account = cmd.account;
				const entry: Entry = {
					action: a,
					reason: cmd.reason,
					amount: 0,
					role: actor.role,
					method: "",
					reference: "",
					rate: 0,
					fee: 0,
					end: session?.end ?? 0,
				};
				if (a === "request") {
					if (
						actor.expertStatus !== "approved" ||
						!summary.canRequest ||
						cmd.version !== summary.version ||
						cmd.account !== "withdrawal"
					)
						throw conflict();
					if (
						cmd.amount < rules.minimum ||
						cmd.amount > Math.min(summary.available, rules.maximum)
					)
						throw invalid("Check withdrawal limits and available earnings.");
					account = "payout-" + randomUUID();
					entry.amount = cmd.amount;
					entry.fee = rules.fee;
				} else {
					if (
						!item ||
						!item.actions.includes(a) ||
						item.version !== cmd.version
					)
						throw conflict();
					entry.amount =
						a === "refund"
							? item.refund
							: a === "paid"
								? item.amount - item.fee
								: item.amount;
				}
				if (a === "submit" || a === "request") {
					const allowed = a === "submit" ? rules.methods : rules.payoutMethods;
					if (
						!allowed
							.split(",")
							.map((m) => m.trim())
							.includes(cmd.method)
					)
						throw invalid("Choose an enabled method.");
					entry.method = cmd.method;
				}
				if (a === "walletPay") entry.method = "Wallet";
				if (
					a === "submit" ||
					a === "paid" ||
					(a === "refund" && item?.destination === "original")
				) {
					if (cmd.reference.length < 3)
						throw invalid("Enter a test reference.");
					entry.reference = cmd.reference;
				}
				if (session && booking) {
					const p = session.policy;
					const f = p.finance ?? defaults;
					if (a === "cancel" || a === "expertCancel") {
						entry.rate =
							a === "expertCancel"
								? f.expertRefund
								: session.start - now >= p.cancellationHours * 3600000
									? f.earlyRefund
									: p.lateRefund;
						await tx
							.update(bookings)
							.set({ status: "cancelled" })
							.where(eq(bookings.id, booking.id));
						await tx
							.update(availabilitySlots)
							.set({ booked: false })
							.where(eq(availabilitySlots.id, booking.availabilitySlotId));
					}
					if (a === "clientMiss") entry.rate = f.missedRefund;
					if (a === "expertMiss") entry.rate = f.expertRefund;
					if (a === "resolve") {
						if (cmd.amount > 100)
							throw invalid("Refund percentage cannot exceed 100.");
						entry.rate = cmd.amount;
					}
					if (a === "replacement") {
						const [slot] = await tx
							.update(availabilitySlots)
							.set({ booked: true })
							.where(
								and(
									eq(availabilitySlots.id, cmd.amount),
									eq(availabilitySlots.expertId, booking.expertId),
									eq(availabilitySlots.booked, false),
									gt(availabilitySlots.startsAt, new Date(now)),
								),
							)
							.returning();
						if (
							!slot ||
							!booking.terms ||
							+slot.endsAt - +slot.startsAt !== session.end - session.start
						)
							throw invalid(
								"Choose an open slot of the same duration for this expert.",
							);
						const id = randomUUID();
						await tx.insert(bookings).values({
							id,
							availabilitySlotId: slot.id,
							startsAt: slot.startsAt,
							endsAt: slot.endsAt,
							status: "confirmed",
							expertId: session.expert,
							clientUserId: session.client,
							terms: {
								...booking.terms,
								service: { ...booking.terms.service, priceCents: 0 },
							},
						});
						entry.reference = id;
					}
				}
				const [posted] = await tx
					.insert(financeEntries)
					.values({
						actor: actor.id,
						account,
						entry,
						reference: entry.reference ? entry.reference.toLowerCase() : null,
					})
					.onConflictDoNothing()
					.returning();
				if (!posted) throw conflict();
				const recipients = session
					? [session.client, session.expert]
					: [item?.events[0].actor ?? actor.id];
				for (const userId of recipients) {
					if (userId === actor.id) continue;
					notify.push(userId);
					await tx.insert(notifications).values({
						id: randomUUID(),
						userId,
						type: "finance",
						title: "Finance update",
						message: titles[a],
						href:
							userId === session?.client
								? "/client/billing"
								: "/expert/earnings",
					});
				}
				return { id: posted.id };
			});
			changed(db, ...notify);
			return result;
		},
	);
};
export default finance;
