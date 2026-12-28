import { randomUUID } from "node:crypto";
import {
	type RecordData,
	type RoomView,
	roomAction,
	type Side,
	type Signal,
} from "@repo/contracts/room";
import { asc, eq } from "drizzle-orm";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";

import { bookings } from "../../../../db/consultation-schema.ts";
import { notifications } from "../../../../db/engagement-schema.ts";
import { financeEntries } from "../../../../db/finance-schema.ts";
import { currentPolicy } from "../../../../marketplace.ts";

type Exchange = { offer: Signal; answer?: Signal; expires: number };
const rooms: FastifyPluginAsyncZod = async (server) => {
	const db = server.database;
	if (!db) return;
	// Single-instance preview. Keep media negotiation out of persistent storage.
	const exchanges = new Map<string, Exchange>();
	const sweep = setInterval(() => {
		for (const [id, x] of exchanges)
			if (x.expires < Date.now()) exchanges.delete(id);
	}, 30000);
	sweep.unref();
	server.addHook("onClose", async () => {
		clearInterval(sweep);
		exchanges.clear();
	});
	server.post(
		"/rooms/:id",
		{
			schema: {
				params: z.object({ id: z.string().min(1).max(150) }),
				body: roomAction,
			},
		},
		async (req, reply) => {
			const actor = await server.requireSession(req, reply, {
				roles: ["client", "expert"],
				requireVerified: true,
			});
			if (!actor) return;
			if (actor.role === "expert" && actor.expertStatus !== "approved")
				throw server.httpErrors.forbidden();
			reply.header("Cache-Control", "no-store");
			const { id } = req.params;
			const command = req.body;
			const side: Side = actor.role === "expert" ? "expert" : "client";
			const other = side === "expert" ? "client" : "expert";
			const notify: string[] = [];
			const result = await db.transaction(async (tx) => {
				const [b] = await tx
					.select()
					.from(bookings)
					.where(eq(bookings.id, id))
					.for("update");
				if (
					!b ||
					(side === "expert" ? b.expertId : b.clientUserId) !== actor.id
				)
					throw server.httpErrors.notFound();
				const start = +b.startsAt;
				const end = +b.endsAt;
				const now = Date.now();
				const {
					policy: { communication },
				} = await currentPolicy(tx);
				const room: RecordData = b.room ?? { attendance: {} };
				const attendance = room.attendance;
				const mine = attendance[side];
				const peer = attendance[other];
				const entries = await tx
					.select({ entry: financeEntries.entry })
					.from(financeEntries)
					.where(eq(financeEntries.account, id))
					.orderBy(asc(financeEntries.id));
				const has = (...actions: string[]) =>
					entries.some((e) => actions.includes(e.entry.action));
				const paid =
					!b.terms?.service.priceCents || has("approve", "walletPay");
				const completed = !!room.completed || has("complete");
				const closed =
					has("clientMiss", "expertMiss", "replacement") ||
					entries.some(
						(e) => e.entry.action === "resolve" && e.entry.rate === 100,
					);
				const contested = has("dispute") && !has("resolve", "replacement");
				const phase: RoomView["phase"] =
					b.status !== "confirmed"
						? "Cancelled"
						: closed
							? "Closed"
							: contested
								? "In review"
								: completed
									? "Completed"
									: !paid
										? "Payment required"
										: now < start
											? "Scheduled"
											: now < end
												? "Live"
												: "Ended";
				const both = !!mine && !!peer;
				const canConfirm =
					phase === "Ended" && both && !mine?.confirmed && !has("resolve");
				const canReview =
					side === "client" && phase === "Completed" && both && !room.review;
				const canShareSummary = () =>
					side === "expert" &&
					!!room.completed &&
					!!attendance.expert?.confirmed &&
					!!attendance.client?.confirmed &&
					!closed &&
					!contested &&
					b.status === "confirmed" &&
					!room.summary;
				const peerOnline = !!peer && !peer.left && now - peer.last < 20000;
				const conflict = () =>
					server.httpErrors.conflict(
						"Room status changed. Refresh and try again.",
					);
				let signal: Signal | undefined;
				let note = "";
				if (command.action === "join" || command.action === "pulse") {
					if (phase !== "Live") throw conflict();
					if (command.action === "pulse" && (!mine || mine.left))
						throw conflict();
					const elapsed =
						mine && !mine.left && now - mine.last < 20000
							? Math.floor(now / 1000) - Math.floor(mine.last / 1000)
							: 0;
					attendance[side] = {
						first: mine?.first ?? now,
						last: now,
						seconds: (mine?.seconds ?? 0) + Math.max(0, elapsed),
					};
					if (
						command.action === "join" ||
						(side === "client" && !command.signal)
					)
						exchanges.delete(id);
					else if (communication.media && command.signal) {
						const s = command.signal;
						if (!b.terms || b.terms.service.format === "Live chat")
							throw conflict();
						if (side === "client" && s.type === "offer") {
							const active = exchanges.get(id);
							if (active?.offer.id === s.id)
								active.expires = Math.min(now + 90000, end);
							else
								exchanges.set(id, {
									offer: s,
									expires: Math.min(now + 90000, end),
								});
						} else if (side === "expert" && s.type === "answer") {
							const x = exchanges.get(id);
							if (x?.offer.id === s.id) x.answer = s;
						} else throw conflict();
					}
					const x = exchanges.get(id);
					if (communication.media && x && x.expires > now && peerOnline)
						signal = side === "expert" ? x.offer : x.answer;
				} else if (command.action === "leave") {
					if (mine) mine.left = true;
					exchanges.delete(id);
				} else if (command.action === "confirm") {
					if (!canConfirm || !mine || !peer) throw conflict();
					mine.confirmed = now;
					note = "Your counterpart confirmed the consultation.";
					if (peer.confirmed) {
						room.completed = now;
						note = "Both participants confirmed completion.";
						if (b.terms?.service.priceCents) {
							await tx.insert(financeEntries).values({
								account: id,
								actor: actor.id,
								entry: {
									role: side,
									action: "complete",
									reason: note,
									amount: b.terms.service.priceCents,
									reference: "",
									method: "",
									fee: 0,
									rate: 0,
									end,
								},
							});
						}
					}
				} else if (command.action === "shareSummary") {
					if (!canShareSummary()) throw conflict();
					room.summary = { text: command.text, sharedAt: now };
					note = "Your expert shared a session summary.";
				} else if (command.action === "review") {
					if (!canReview) throw conflict();
					room.review = { ...command.review, at: now };
					note = "A verified consultation received a review.";
				}
				if (command.action !== "status") {
					await tx.update(bookings).set({ room }).where(eq(bookings.id, id));
					if (note)
						notify.push(side === "expert" ? b.clientUserId : b.expertId);
					if (note)
						await tx.insert(notifications).values({
							id: randomUUID(),
							userId: side === "expert" ? b.clientUserId : b.expertId,
							type: "consultation",
							title: "Consultation update",
							message: note,
							href:
								command.action === "shareSummary"
									? "/client/summaries/" + encodeURIComponent(id)
									: side === "expert"
										? "/client/bookings/" + id
										: "/expert/sessions/" + id,
						});
				}
				return {
					side,
					format: b.terms?.service.format ?? "Live chat",
					start,
					end,
					now,
					phase: room.completed && phase === "Ended" ? "Completed" : phase,
					communication,
					peerOnline: communication.presence && peerOnline,
					attendance,
					signal,
					canConfirm: canConfirm && !mine?.confirmed,
					confirmed: !!mine?.confirmed,
					canShareSummary: canShareSummary(),
					summary: room.summary,
					canReview: canReview && !room.review,
					reviewed: !!room.review,
				} satisfies RoomView;
			});
			server.alerts.changed(...notify);
			return result;
		},
	);
};
export default rooms;
