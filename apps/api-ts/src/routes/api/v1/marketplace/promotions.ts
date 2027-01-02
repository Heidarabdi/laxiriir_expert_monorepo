import { eq, sql } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { user } from "../../../../db/auth-schema.ts";
import { experts } from "../../../../db/consultation-schema.ts";
import { financeEntries } from "../../../../db/finance-schema.ts";
import { categoryVisible, currentPolicy } from "../../../../marketplace.ts";
import { placement, promotions } from "../../../../promotions.ts";

const routes: FastifyPluginAsyncZod = async (server) => {
	const db = server.database;
	if (!db) return;
	const access = {
		roles: ["expert" as const, "admin" as const],
		requireVerified: true,
	};
	server.get("/promotions", async (req, reply) => {
		const actor = await server.requireSession(req, reply, access);
		if (!actor) return;
		const { policy } = await currentPolicy(db);
		const rows = await promotions(db);
		const profiles = await db
			.select({ id: experts.id, name: experts.displayName })
			.from(experts);
		const items = rows
			.filter(
				(r) => actor.role === "admin" || r.account === "sponsor:" + actor.id,
			)
			.map((r) => {
				const expertId = r.account.slice(8);
				return {
					expertId,
					name:
						profiles.find((e) => e.id === expertId)?.name ?? "Former expert",
					version: r.id,
					action: r.entry.action,
					price: r.entry.amount,
					days: r.entry.rate,
					end: r.entry.end,
					reason: r.entry.reason,
					reference: r.entry.reference,
					active: placement(r, Date.now()),
				};
			});
		return { rules: policy.promotion, items };
	});
	server.post(
		"/promotions",
		{
			schema: {
				body: z.object({
					action: z.enum([
						"sponsorRequest",
						"sponsorApprove",
						"sponsorReject",
						"sponsorStop",
					]),
					version: z.number().int().nonnegative(),
					expertId: z.string().min(1),
					price: z.number().int(),
					days: z.number().int(),
					reason: z.string().trim().min(3).max(300),
					reference: z.string().trim().max(80),
				}),
			},
		},
		async (req, reply) => {
			const actor = await server.requireSession(req, reply, access);
			if (!actor) return;
			const { action, version, expertId, price, days, reason, reference } =
				req.body;
			const request = action === "sponsorRequest";
			const approve = action === "sponsorApprove";
			if (
				request
					? actor.role !== "expert" || expertId !== actor.id
					: actor.role !== "admin"
			)
				throw server.httpErrors.forbidden();
			return db.transaction(async (tx) => {
				await tx.execute(sql`select pg_advisory_xact_lock(987126)`);
				const { policy } = await currentPolicy(tx);
				const rules = policy.promotion;
				const account = "sponsor:" + expertId;
				const now = Date.now();
				const rows = await promotions(tx);
				const last = rows.find((r) => r.account === account);
				const conflict = () =>
					server.httpErrors.conflict(
						"Promotion or availability changed. Refresh to review.",
					);
				if ((last?.id ?? 0) !== version) throw conflict();
				const pending = last?.entry.action === "sponsorRequest";
				const active = last && placement(last, now);
				if (
					request
						? active || pending
						: action === "sponsorStop"
							? !active
							: !pending
				)
					throw conflict();
				if (
					!request &&
					(price !== last?.entry.amount || days !== last.entry.rate)
				)
					throw conflict();
				if (request || approve) {
					const [profile] = await tx
						.select({ expert: experts, status: user.expertStatus })
						.from(experts)
						.innerJoin(user, eq(user.id, experts.id))
						.where(eq(experts.id, expertId))
						.for("update");
					if (
						!rules.enabled ||
						!profile?.expert.active ||
						profile.status !== "approved" ||
						!categoryVisible(policy, profile.expert.category)
					)
						throw conflict();
					if (request && (rules.priceCents !== price || rules.days !== days))
						throw conflict();
					if (
						approve &&
						rows.filter((r) => placement(r, now)).length >= rules.slots
					)
						throw server.httpErrors.conflict(
							"All sponsored spaces are occupied.",
						);
					if (approve && price > 0 && reference.length < 3)
						throw server.httpErrors.badRequest(
							"Confirm the simulated payment with a unique reference.",
						);
				}
				const [saved] = await tx
					.insert(financeEntries)
					.values({
						account,
						actor: actor.id,
						reference: approve && reference ? reference.toLowerCase() : null,
						entry: {
							action,
							role: actor.role,
							reason,
							amount: price,
							rate: days,
							method: "Sponsored listing",
							fee: 0,
							end: approve ? now + days * 86400000 : 0,
							reference: approve ? reference : "",
						},
					})
					.onConflictDoNothing()
					.returning();
				if (!saved) throw conflict();
				return { id: saved.id };
			});
		},
	);
};
export default routes;
