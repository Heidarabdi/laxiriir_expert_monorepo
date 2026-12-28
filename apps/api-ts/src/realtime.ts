import { type LiveEvent, liveFrame, type Side } from "@repo/contracts/room";
import { fromNodeHeaders } from "better-auth/node";
import { eq } from "drizzle-orm";
import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import type { WebSocket } from "ws";
import { z } from "zod";
import { subscribe } from "./alerts.ts";
import type { AppOptions } from "./app-options.ts";
import { bookings } from "./db/consultation-schema.ts";
import { financeEntries } from "./db/finance-schema.ts";
import { currentPolicy } from "./marketplace.ts";

type Peer = {
	socket: WebSocket;
	side: Side;
	id: string;
	send: (event: LiveEvent) => void;
};
export class LiveRooms {
	private connections = new Map<string, Set<Peer>>();
	publish(id: string, event: LiveEvent, except?: Side) {
		for (const peer of this.connections.get(id) ?? [])
			if (peer.side !== except) peer.send(event);
	}
	connect(peer: Peer) {
		const group = this.connections.get(peer.id) ?? new Set<Peer>();
		for (const p of group)
			if (p.side === peer.side) {
				group.delete(p);
				p.socket.close(4001, "Replaced");
			}
		group.add(peer);
		this.connections.set(peer.id, group);
		peer.socket.once("close", () => {
			if (!group.delete(peer)) return;
			if (!group.size) this.connections.delete(peer.id);
			else
				this.publish(peer.id, { kind: "presence", online: false }, peer.side);
		});
		peer.send({ kind: "ready" });
		peer.send({ kind: "presence", online: group.size === 2 });
		this.publish(peer.id, { kind: "presence", online: true }, peer.side);
	}
}
declare module "fastify" {
	interface FastifyInstance {
		liveRooms: LiveRooms;
	}
}

export const realtime: FastifyPluginAsync<AppOptions> = async (
	server,
	{ auth, database: db, config },
) => {
	if (!db || !auth || config.PUBLIC_PREVIEW) return;
	const identities = new WeakMap<FastifyRequest, string>();
	async function subscriber(req: FastifyRequest) {
		if (
			!req.headers.origin ||
			!config.TRUSTED_ORIGINS.includes(req.headers.origin) ||
			!db
		)
			return;
		const session = await auth?.api.getSession({
			headers: fromNodeHeaders(req.headers),
		});
		if (
			!session ||
			(!session.user.emailVerified && config.NODE_ENV !== "development")
		)
			return;
		if (!(await currentPolicy(db)).policy.dashboard.liveAlerts) return;
		return session.user.id;
	}
	server.get(
		"/api/v1/notifications/live",
		{
			websocket: true,
			preValidation: async (req, reply) => {
				const id = await subscriber(req);
				if (!id) return reply.code(403).send();
				identities.set(req, id);
			},
		},
		(socket, req) => {
			const id = identities.get(req);
			if (!id) return socket.close(1008);
			const wake = () => {
				if (socket.readyState === 1 && !socket.bufferedAmount)
					socket.send("refresh");
			};
			const off = subscribe(db, id, wake);
			let alive = true;
			socket.on("pong", () => {
				alive = true;
			});
			socket.on("error", () => socket.terminate());
			socket.on("message", () => socket.close(1008));
			const timer = setInterval(() => {
				if (!alive) return socket.terminate();
				alive = false;
				socket.ping();
				void subscriber(req)
					.then((current) => {
						if (current !== id) socket.close(1008);
					})
					.catch(() => socket.close(1011));
			}, 30000);
			socket.once("close", () => {
				off();
				clearInterval(timer);
			});
			wake();
		},
	);
	const params = z.object({ id: z.string().min(1).max(150) });
	async function authorize(request: FastifyRequest, id: string) {
		if (
			!request.headers.origin ||
			!config.TRUSTED_ORIGINS.includes(request.headers.origin)
		)
			return;
		const current = await auth?.api.getSession({
			headers: fromNodeHeaders(request.headers),
		});
		if (!current || !db) return;
		const actor = current.user as {
			id: string;
			role: string;
			expertStatus: string;
			emailVerified: boolean;
		};
		if (
			(!actor.emailVerified && config.NODE_ENV !== "development") ||
			(actor.role !== "expert" && actor.role !== "client") ||
			(actor.role === "expert" && actor.expertStatus !== "approved")
		)
			return;
		const side: Side = actor.role;
		const [b] = await db.select().from(bookings).where(eq(bookings.id, id));
		const now = Date.now();
		if (
			!b ||
			b.status !== "confirmed" ||
			+b.startsAt > now ||
			+b.endsAt <= now ||
			(side === "client" ? b.clientUserId : b.expertId) !== actor.id
		)
			return;
		const p = b.room?.attendance[side];
		if (!p || p.left || now - p.last > 20000) return;
		const rows = await db
			.select({ entry: financeEntries.entry })
			.from(financeEntries)
			.where(eq(financeEntries.account, id));
		if (
			b.terms?.service.priceCents &&
			!rows.some((r) => ["approve", "walletPay"].includes(r.entry.action))
		)
			return;
		if (
			rows.some((r) =>
				[
					"complete",
					"dispute",
					"expertMiss",
					"clientMiss",
					"cancel",
					"expertCancel",
				].includes(r.entry.action),
			)
		)
			return;
		const { policy } = await currentPolicy(db);
		return {
			side,
			end: +b.endsAt,
			controls: policy.communication,
			media:
				!!b.terms &&
				b.terms.service.format !== "Live chat" &&
				policy.communication.media,
		};
	}
	type Grant = NonNullable<Awaited<ReturnType<typeof authorize>>>;
	const grants = new WeakMap<FastifyRequest, Grant>();
	server.get<{ Params: { id: string } }>(
		"/api/v1/marketplace/rooms/:id/live",
		{
			websocket: true,
			preValidation: async (req, reply) => {
				const grant = await authorize(req, req.params.id);
				if (!grant?.controls.sockets)
					return reply
						.code(403)
						.send({ message: "Join an active consultation first." });
				grants.set(req, grant);
			},
		},
		(socket, request) => {
			const grant = grants.get(request);
			if (!grant) {
				socket.close(1008);
				return;
			}
			const { id } = request.params;
			const { side } = grant;
			let controls = grant.controls;
			let media = grant.media;
			let alive = true;
			let pending: Promise<void> | undefined;
			let count = 0;
			const deadline = setTimeout(
				() => socket.close(1000, "Ended"),
				Math.max(0, grant.end - Date.now()),
			);
			function refresh() {
				pending ??= verify();
				return pending;
			}
			async function verify() {
				try {
					const next = await authorize(request, id);
					if (!next || next.side !== side || !next.controls.sockets) {
						socket.close(1008, "Access ended");
						return;
					}
					controls = next.controls;
					media = next.media;
				} catch {
					socket.close(1011);
				} finally {
					pending = undefined;
				}
			}
			const heartbeat = setInterval(() => {
				if (!alive) return socket.terminate();
				alive = false;
				count = 0;
				socket.ping();
				void refresh();
			}, 12000);
			socket.on("pong", () => {
				alive = true;
			});
			socket.on("error", () => socket.terminate());
			socket.once("close", () => {
				clearInterval(heartbeat);
				clearTimeout(deadline);
			});
			function allowed(kind: LiveEvent["kind"]) {
				if (kind === "signal" || kind === "restart") return media;
				if (kind === "typing") return controls.typing;
				if (kind === "presence") return controls.presence;
				if (kind === "read" || kind === "delivered") return controls.receipts;
				return true;
			}
			socket.on("message", async (raw, binary) => {
				if (binary || ++count > 48 || Date.now() >= grant.end)
					return socket.close(1008);
				try {
					const event = liveFrame.parse(JSON.parse(raw.toString()));
					await refresh();
					if (
						socket.readyState !== 1 ||
						!allowed(event.kind) ||
						Date.now() >= grant.end
					)
						return;
					if (
						event.kind === "signal" &&
						event.signal &&
						event.signal.type !== (side === "client" ? "offer" : "answer")
					)
						return socket.close(1008);
					server.liveRooms.publish(id, event, side);
				} catch {
					socket.close(1007);
				}
			});
			server.liveRooms.connect({
				id,
				side,
				socket,
				send: (event) => {
					if (
						!allowed(event.kind) ||
						Date.now() >= grant.end ||
						socket.readyState !== 1
					)
						return;
					if (socket.bufferedAmount > 256000) {
						socket.close(1013);
						return;
					}
					socket.send(JSON.stringify(event));
				},
			});
		},
	);
	server.post(
		"/api/v1/marketplace/rooms/:id/ice",
		{ schema: { params } },
		async (request, reply) => {
			const grant = await authorize(
				request,
				(request.params as { id: string }).id,
			);
			if (
				!grant?.media ||
				!grant.controls.turn ||
				!config.TURN_ALLOWED ||
				!config.TURN_KEY_ID ||
				!config.TURN_KEY_API_TOKEN
			)
				return reply.code(403).send({ message: "TURN disabled" });
			const ttl = Math.min(3600, Math.floor((grant.end - Date.now()) / 1000));
			if (ttl < 1) return reply.code(403).send();
			const response = await fetch(
				"https://rtc.live.cloudflare.com/v1/turn/keys/" +
					encodeURIComponent(config.TURN_KEY_ID) +
					"/credentials/generate-ice-servers",
				{
					method: "POST",
					headers: {
						Authorization: "Bearer " + config.TURN_KEY_API_TOKEN,
						"Content-Type": "application/json",
					},
					body: JSON.stringify({ ttl }),
					signal: AbortSignal.timeout(5000),
				},
			);
			if (!response.ok)
				return reply.code(503).send({ message: "Relay unavailable" });
			reply.header("Cache-Control", "private, no-store");
			return z
				.object({
					iceServers: z.array(
						z.object({
							urls: z.union([z.string(), z.array(z.string())]),
							username: z.string().optional(),
							credential: z.string().optional(),
						}),
					),
				})
				.parse(await response.json());
		},
	);
};
