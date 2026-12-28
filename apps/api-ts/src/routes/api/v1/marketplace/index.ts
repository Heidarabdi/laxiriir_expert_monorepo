import {
	applicationSchema,
	policySchema,
	reviewSchema,
	servicesSchema,
} from "@repo/contracts/marketplace";
import { and, desc, eq } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { user } from "../../../../db/auth-schema.ts";
import { experts } from "../../../../db/consultation-schema.ts";
import { applications, policies } from "../../../../db/marketplace-schema.ts";
import { currentPolicy } from "../../../../marketplace.ts";
import finance from "./finance.ts";
import sponsor from "./promotions.ts";
import rooms from "./rooms.ts";

const routes: FastifyPluginAsyncZod = async (server) => {
	const db = server.database;
	if (!db || !("requireSession" in server)) return;
	server.register(finance);
	server.register(sponsor);
	server.register(rooms);
	const admin = { roles: ["admin" as const], requireVerified: true };
	const expert = { roles: ["expert" as const], requireVerified: true };
	const conflict = () =>
		server.httpErrors.conflict(
			"This record changed. Reload and review it again.",
		);
	server.get("/dashboard", async (req, reply) => {
		if (!(await server.requireSession(req, reply, { requireVerified: true })))
			return;
		return (await currentPolicy(db)).policy.dashboard;
	});
	server.get("/settings", async (req, reply) => {
		if (!(await server.requireSession(req, reply, admin))) return;
		const history = await db
			.select({
				actor: user.name,
				policy: policies.policy,
				revision: policies.revision,
				createdAt: policies.createdAt,
			})
			.from(policies)
			.innerJoin(user, eq(user.id, policies.actor))
			.orderBy(desc(policies.revision))
			.limit(20);
		return {
			history,
			turnReady: !!(
				server.config.TURN_ALLOWED &&
				server.config.TURN_KEY_ID &&
				server.config.TURN_KEY_API_TOKEN
			),
			...(await currentPolicy(db)),
		};
	});
	server.put(
		"/settings",
		{
			schema: {
				body: z.object({
					revision: z.number().int().nonnegative(),
					policy: policySchema,
				}),
			},
		},
		async (req, reply) => {
			const actor = await server.requireSession(req, reply, admin);
			if (!actor) return;
			if (
				req.body.policy.communication.turn &&
				!(
					server.config.TURN_ALLOWED &&
					server.config.TURN_KEY_ID &&
					server.config.TURN_KEY_API_TOKEN
				)
			)
				throw server.httpErrors.badRequest("TURN is disabled on this server.");
			const before = await currentPolicy(db);
			if (req.body.revision !== before.revision) throw conflict();
			if (
				before.policy.categories.some(
					(c) =>
						!req.body.policy.categories.some(
							(updated) => updated.name === c.name,
						),
				)
			)
				throw server.httpErrors.badRequest(
					"Pause existing categories instead of deleting or renaming them.",
				);
			const [saved] = await db
				.insert(policies)
				.values({
					actor: actor.id,
					policy: req.body.policy,
					revision: before.revision + 1,
				})
				.onConflictDoNothing()
				.returning();
			if (!saved) throw conflict();
			return { revision: saved.revision };
		},
	);
	server.get("/application", async (req, reply) => {
		const actor = await server.requireSession(req, reply, expert);
		if (!actor) return;
		const [last] = await db
			.select()
			.from(applications)
			.where(eq(applications.expertId, actor.id))
			.orderBy(desc(applications.revision))
			.limit(1);
		const { policy } = await currentPolicy(db);
		return {
			categories: policy.categories.filter((c) => c.active),
			application: last
				? {
						details: last.details,
						revision: last.revision,
						reason: last.reason,
						state: last.state,
					}
				: null,
		};
	});
	server.post(
		"/application",
		{
			schema: {
				body: z.object({
					revision: z.number().int().nonnegative(),
					details: applicationSchema,
				}),
			},
		},
		async (req, reply) => {
			const actor = await server.requireSession(req, reply, expert);
			if (!actor) return;
			const { details, revision } = req.body;
			return db.transaction(async (tx) => {
				const [identity] = await tx
					.select()
					.from(user)
					.where(eq(user.id, actor.id))
					.for("update");
				if (identity.expertStatus !== "pending_review")
					throw server.httpErrors.forbidden("Application is closed.");
				const [last] = await tx
					.select()
					.from(applications)
					.where(eq(applications.expertId, actor.id))
					.orderBy(desc(applications.revision))
					.limit(1);
				if (
					(last?.revision ?? 0) !== revision ||
					(last && last.state !== "changes")
				)
					throw conflict();
				const { policy } = await currentPolicy(tx);
				if (
					!policy.categories.some(
						(c) => c.active && c.name === details.category,
					)
				)
					throw server.httpErrors.badRequest("Choose an active specialty.");
				await tx.insert(applications).values({
					expertId: actor.id,
					actor: actor.id,
					details,
					state: "submitted",
					reason: "",
				});
				return { ok: true };
			});
		},
	);
	server.get("/reviews", async (req, reply) => {
		if (!(await server.requireSession(req, reply, admin))) return;
		const rows = await db
			.selectDistinctOn([applications.expertId], {
				name: user.name,
				expertId: applications.expertId,
				revision: applications.revision,
				details: applications.details,
				reason: applications.reason,
				state: applications.state,
				createdAt: applications.createdAt,
			})
			.from(applications)
			.innerJoin(user, eq(applications.expertId, user.id))
			.where(eq(user.expertStatus, "pending_review"))
			.orderBy(applications.expertId, desc(applications.revision));
		return { items: rows.filter((row) => row.state === "submitted") };
	});
	server.post(
		"/reviews/:id",
		{
			schema: {
				params: z.object({ id: z.string().min(1) }),
				body: reviewSchema,
			},
		},
		async (req, reply) => {
			const actor = await server.requireSession(req, reply, admin);
			if (!actor) return;
			const expertId = req.params.id;
			const review = req.body;
			return db.transaction(async (tx) => {
				const [identity] = await tx
					.select()
					.from(user)
					.where(and(eq(user.id, expertId), eq(user.role, "expert")))
					.for("update");
				const [last] = await tx
					.select()
					.from(applications)
					.where(eq(applications.expertId, expertId))
					.orderBy(desc(applications.revision))
					.limit(1);
				if (
					identity?.expertStatus !== "pending_review" ||
					last?.revision !== review.revision ||
					last.state !== "submitted"
				)
					throw conflict();
				const details = last.details;
				const approved = review.decision === "approve";
				if (approved) {
					const { policy } = await currentPolicy(tx);
					if (
						!policy.categories.some(
							(c) => c.name === details.category && c.active,
						)
					)
						throw server.httpErrors.conflict(
							"Category paused. Request a different specialty.",
						);
				}
				await tx.insert(applications).values({
					actor: actor.id,
					expertId,
					details,
					state: review.decision,
					review,
					reason: review.reason,
				});
				if (review.decision !== "changes") {
					await tx
						.update(user)
						.set({ expertStatus: approved ? "approved" : "rejected" })
						.where(eq(user.id, expertId));
				}
				if (approved) {
					const { title, category, languages, location, bio } = details;
					const fields = {
						title,
						category,
						languages,
						location,
						bio,
						displayName: identity.name,
						active: true,
						credentialsChecked: true,
						updatedAt: new Date(),
					};
					await tx
						.insert(experts)
						.values({
							...fields,
							id: expertId,
							hourlyRateCents: 0,
							avatarUrl:
								"https://api.dicebear.com/9.x/initials/svg?seed=" +
								encodeURIComponent(identity.name),
						})
						.onConflictDoUpdate({ target: experts.id, set: fields });
				}
				return { ok: true };
			});
		},
	);
	server.put(
		"/services",
		{ schema: { body: z.object({ services: servicesSchema }) } },
		async (req, reply) => {
			const actor = await server.requireSession(req, reply, expert);
			if (!actor) return;
			if (actor.expertStatus !== "approved")
				throw server.httpErrors.forbidden();
			const [saved] = await db
				.update(experts)
				.set({ services: req.body.services, updatedAt: new Date() })
				.where(and(eq(experts.id, actor.id), eq(experts.active, true)))
				.returning({ id: experts.id });
			if (!saved) throw conflict();
			return { ok: true };
		},
	);
};
export default routes;
