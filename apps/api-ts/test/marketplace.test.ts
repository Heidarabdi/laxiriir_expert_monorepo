import { once } from "node:events";
import { defaultPolicy } from "@repo/contracts/marketplace";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import WebSocket from "ws";
import {
	availabilitySlots,
	bookings as storedBookings,
} from "../src/db/consultation-schema.js";
import { createTestApplication } from "./application.js";

it("reviews applications, blocks bypasses and locks booking prices and policy", async () => {
	const app = await createTestApplication({
		NODE_ENV: "development",
		MANUAL_EXPERT_REVIEW: "true",
		AUTH_BOOTSTRAP_ADMIN_EMAILS: "admin@example.test",
	});
	try {
		let addressIndex = 0;
		async function register(name: string, role = "client") {
			// Model distinct participants instead of charging the entire workflow to one IP.
			const remoteAddress = "192.0.2." + ++addressIndex;
			const response = await app.server.inject({
				remoteAddress,
				method: "POST",
				url: "/api/auth/sign-up/email",
				payload: {
					name,
					email: name + "@example.test",
					role,
					password: "test-password-123456",
				},
			});
			expect(response.statusCode, response.body).toBe(200);
			const cookie = response.cookies
				.map((c) => c.name + "=" + c.value)
				.join("; ");
			return {
				cookie,
				id: response.json().user.id as string,
				send: (
					path: string,
					method: "GET" | "POST" | "PUT" | "PATCH" = "GET",
					payload?: Record<string, unknown>,
				) =>
					app.server.inject({
						remoteAddress,
						url: "/api/v1/" + path,
						method,
						headers: { cookie },
						payload,
					}),
			};
		}
		const admin = await register("admin");
		const expert = await register("expert", "expert");
		const client = await register("client");
		const settings = "marketplace/settings";
		const application = "marketplace/application";
		const services = "marketplace/services";
		const review = "marketplace/reviews/" + expert.id;
		expect((await client.send(settings)).statusCode).toBe(403);
		const first = await admin.send(settings);
		expect(first.statusCode, first.body).toBe(200);
		const policy = {
			...defaultPolicy,
			promotion: { enabled: true, priceCents: 1000, days: 7, slots: 2 },
			commission: 12,
			reschedules: 0,
		};
		expect(
			(
				await admin.send(settings, "PUT", {
					policy: { ...policy, holdHours: 1 },
					revision: 0,
				})
			).statusCode,
		).toBe(400);
		expect(
			(await admin.send(settings, "PUT", { policy, revision: 0 })).statusCode,
		).toBe(200);
		expect(
			(await admin.send(settings, "PUT", { policy, revision: 0 })).statusCode,
		).toBe(409);
		expect(
			(await admin.send("admin/experts/" + expert.id + "/approve", "PATCH"))
				.statusCode,
		).toBe(409);
		expect(
			(await expert.send(services, "PUT", { services: [] })).statusCode,
		).toBe(403);
		const details = {
			category: policy.categories[0].name,
			title: "Consultant",
			bio: "I offer synthetic test consultations about software development.",
			location: "Test City",
			languages: "Somali",
			evidence: "fictional private ID",
		};
		const submit = await expert.send(application, "POST", {
			details,
			revision: 0,
		});
		expect(submit.statusCode, submit.body).toBe(200);
		async function revision() {
			return (await expert.send(application)).json().application
				.revision as number;
		}
		const request = {
			revision: await revision(),
			decision: "changes",
			identityChecked: true,
			credentialsChecked: false,
			reason: "Update your experience",
		};
		expect(
			(await admin.send(review, "POST", { ...request, decision: "approve" }))
				.statusCode,
		).toBe(400);
		expect((await admin.send(review, "POST", request)).statusCode).toBe(200);
		expect(
			(
				await expert.send(application, "POST", {
					details,
					revision: await revision(),
				})
			).statusCode,
		).toBe(200);
		expect((await admin.send(review, "POST", request)).statusCode).toBe(409);
		const approval = await admin.send(review, "POST", {
			...request,
			revision: await revision(),
			decision: "approve",
			credentialsChecked: true,
			reason: "Checks complete",
		});
		expect(approval.statusCode, approval.body).toBe(200);
		const service = {
			name: "Coaching",
			minutes: 30,
			format: "Voice",
			priceCents: 2250,
		};
		expect(
			(await expert.send(services, "PUT", { services: [service] })).statusCode,
		).toBe(200);
		const promos = "marketplace/promotions";
		const promoRequest = {
			expertId: expert.id,
			version: 0,
			action: "sponsorRequest",
			price: 1000,
			days: 7,
			reference: "",
			reason: "Test placement",
		};
		expect((await client.send(promos, "POST", promoRequest)).statusCode).toBe(
			403,
		);
		const sent = await expert.send(promos, "POST", promoRequest);
		expect(sent.statusCode, sent.body).toBe(200);
		const approve = {
			...promoRequest,
			version: sent.json().id,
			action: "sponsorApprove",
			reference: "Test-sponsor-27",
		};
		expect((await expert.send(promos, "POST", approve)).statusCode).toBe(403);
		expect((await admin.send(promos, "POST", approve)).statusCode).toBe(200);
		expect((await admin.send(promos, "POST", approve)).statusCode).toBe(409);
		expect(
			(await client.send("experts")).json().experts[0].sponsoredUntil,
		).toBeGreaterThan(Date.now());
		const directory = await client.send("experts");
		expect(directory.body).toContain("Coaching");
		expect(directory.body).not.toContain(details.evidence);
		const start = Date.now() + 7 * 86400000;
		const [slot] = await app.database
			.insert(availabilitySlots)
			.values({
				expertId: expert.id,
				startsAt: new Date(start),
				endsAt: new Date(start + 1800000),
			})
			.returning();
		const bookings = "client/bookings";
		expect(
			(
				await client.send(bookings, "POST", {
					availabilitySlotId: slot.id,
					service: { ...service, priceCents: 1 },
				})
			).statusCode,
		).toBe(409);
		const booked = await client.send(bookings, "POST", {
			availabilitySlotId: slot.id,
			service,
		});
		expect(booked.statusCode, booked.body).toBe(201);
		expect(
			(
				await admin.send(settings, "PUT", {
					revision: 1,
					policy: {
						...policy,
						commission: 20,
						categories: policy.categories.map((c, i) => ({
							...c,
							active: i !== 0,
						})),
					},
				})
			).statusCode,
		).toBe(200);
		expect((await client.send("experts")).body).not.toContain("Coaching");
		expect(
			(await client.send(bookings)).json().bookings[0].terms,
		).toMatchObject({ revision: 1, policy: { commission: 12 }, service });
		const account = booked.json().booking.id;
		const path = "marketplace/finance";
		const act = async (
			who: typeof client,
			action: string,
			extra: Record<string, unknown> = {},
			expected = 200,
		) => {
			const responseState = await who.send(path);
			expect(responseState.statusCode, responseState.body).toBe(200);
			const state = responseState.json();
			const target = extra.account ?? account;
			const version =
				state.items.find((i: { account: string }) => i.account === target)
					?.version ?? state.version;
			const response = await who.send(path, "POST", {
				account,
				version,
				action,
				reason: "Synthetic test",
				...extra,
			});
			expect(response.statusCode, response.body).toBe(expected);
		};
		const proof = { reference: "Receipt-25", method: policy.finance.methods };
		await act(client, "submit", proof);
		await act(client, "approve", {}, 409);
		await act(admin, "reject");
		await act(client, "submit", proof, 409);
		await act(client, "submit", { ...proof, reference: "Receipt-26" });
		await act(admin, "approve");
		await act(admin, "approve", {}, 409);
		await act(admin, "complete", {}, 409);
		await act(client, "cancel");
		await act(client, "wallet");
		await act(admin, "authorize");
		await act(admin, "refund");
		await act(admin, "refund", {}, 409);
		expect((await client.send(path)).json().wallet).toBe(2250);
		const second = "synthetic-completed";
		const end = Date.now() - 3600000;
		await app.database.insert(storedBookings).values({
			id: second,
			clientUserId: client.id,
			expertId: expert.id,
			availabilitySlotId: slot.id,
			startsAt: new Date(end - 1800000),
			endsAt: new Date(end),
			status: "confirmed",
			terms: booked.json().booking.terms,
		});
		const inbox = async (who: typeof client) =>
			(await who.send("notifications"))
				.json()
				.notifications.filter(
					(item: { title: string }) => item.title === "Upcoming consultation",
				);
		expect(
			(await client.send("marketplace/dashboard")).json().reminderMinutes,
		).toBe(30);
		await app.database
			.update(storedBookings)
			.set({
				startsAt: new Date(Date.now() + 600000),
				endsAt: new Date(Date.now() + 2400000),
			})
			.where(eq(storedBookings.id, second));
		expect(await inbox(client)).toHaveLength(1);
		expect(await inbox(client)).toHaveLength(1);
		expect(await inbox(expert)).toHaveLength(1);
		expect(await inbox(admin)).toHaveLength(0);
		const room = "marketplace/rooms/" + second;
		const call = (who: typeof client, action: string, extra = {}) =>
			who.send(room, "POST", { action, ...extra });
		expect((await call(client, "status")).json().phase).toBe(
			"Payment required",
		);
		expect((await call(client, "join")).statusCode).toBe(409);
		await act(client, "walletPay", { account: second });
		const stranger = await register("stranger");
		expect((await call(stranger, "status")).statusCode).toBe(404);
		await app.database
			.update(storedBookings)
			.set({
				startsAt: new Date(Date.now() - 60000),
				endsAt: new Date(Date.now() + 600000),
			})
			.where(eq(storedBookings.id, second));
		expect(await inbox(client)).toHaveLength(0);
		expect((await call(client, "join")).json().phase).toBe("Live");
		expect((await call(expert, "join")).json().peerOnline).toBe(true);
		const live = "/api/v1/" + room + "/live";
		const address = await app.server.listen({ host: "127.0.0.1", port: 0 });
		const connect = async (
			cookie: string,
			origin = "http://localhost:3000",
		) => {
			const socket = new WebSocket(address.replace("http:", "ws:") + live, {
				headers: { cookie, origin },
			});
			await once(socket, "open");
			return socket;
		};
		await expect(
			connect(client.cookie, "https://untrusted.example.test"),
		).rejects.toThrow("403");
		await expect(connect("")).rejects.toThrow("403");
		expect((await client.send(room + "/ice", "POST", {})).statusCode).toBe(403);
		const alerts = new WebSocket(
			address.replace("http:", "ws:") + "/api/v1/notifications/live",
			{ headers: { cookie: expert.cookie, origin: "http://localhost:3000" } },
		);
		await once(alerts, "message", { signal: AbortSignal.timeout(5000) });
		const one = await connect(client.cookie);
		const two = await connect(expert.cookie);
		try {
			const typing = new Promise((resolve) =>
				two.on("message", (raw) => {
					const msg = JSON.parse(raw.toString());
					if (msg.kind === "typing") resolve(msg.active);
				}),
			);
			one.send(JSON.stringify({ kind: "typing", active: true }));
			expect(await typing).toBe(true);
			const delivered = new Promise((resolve) =>
				two.on("message", (raw) => {
					if (JSON.parse(raw.toString()).kind === "messages") resolve(true);
				}),
			);
			const draft = {
				body: "Room update",
				clientMessageId: crypto.randomUUID(),
			};
			const refresh = once(alerts, "message", {
				signal: AbortSignal.timeout(5000),
			});
			const msg = await client.send("messages/" + second, "POST", draft);
			expect(msg.statusCode, msg.body).toBe(201);
			expect(await delivered).toBe(true);
			expect((await refresh)[0].toString()).toBe("refresh");
			const retry = await client.send("messages/" + second, "POST", draft);
			expect(retry.json()).toEqual(msg.json());
		} finally {
			alerts.terminate();
			one.terminate();
			two.terminate();
		}
		const signal = {
			id: "c50b3259-9edd-49b7-8594-65bc5e5eea00",
			type: "offer",
			sdp: "test negotiation",
		};
		expect((await call(client, "pulse", { signal })).statusCode).toBe(200);
		expect((await call(expert, "pulse")).json().signal).toEqual(signal);
		expect((await call(expert, "confirm")).statusCode).toBe(409);
		await app.database
			.update(storedBookings)
			.set({ startsAt: new Date(end - 1800000), endsAt: new Date(end) })
			.where(eq(storedBookings.id, second));
		expect((await call(client, "confirm")).json().confirmed).toBe(true);
		const summary = { text: "Private test recap.\nPractice the steps." };
		const share = (actor: typeof client, body = summary) =>
			call(actor, "shareSummary", body);
		expect((await share(expert)).statusCode).toBe(409);
		expect((await call(expert, "confirm")).json()).toMatchObject({
			phase: "Completed",
			canShareSummary: true,
		});
		expect((await share(stranger)).statusCode).toBe(404);
		expect((await share(client)).statusCode).toBe(409);
		expect((await share(expert, { text: "   " })).statusCode).toBe(400);
		expect((await share(expert, { text: "a".repeat(2001) })).statusCode).toBe(
			400,
		);
		expect((await share(expert)).json()).toMatchObject({
			canShareSummary: false,
			summary,
		});
		expect((await share(expert, { text: "Duplicate" })).statusCode).toBe(409);
		expect((await call(client, "status")).json().summary).toMatchObject(
			summary,
		);
		expect((await call(stranger, "status")).statusCode).toBe(404);
		expect((await call(admin, "status")).statusCode).toBe(403);
		const notices = await client.send("notifications");
		expect(
			notices
				.json()
				.notifications.filter(
					(n: { href: string }) => n.href === "/client/summaries/" + second,
				),
		).toHaveLength(1);
		expect(notices.body).not.toContain("Private test recap");
		await act(admin, "complete", { account: second }, 409);
		const reviewData = { review: { stars: 5, comment: "Great explanation" } };
		expect((await call(expert, "review", reviewData)).statusCode).toBe(409);
		expect((await call(client, "review", reviewData)).statusCode).toBe(200);
		expect((await call(client, "review", reviewData)).statusCode).toBe(409);
		expect((await expert.send(path)).json()).toMatchObject({
			available: 0,
			pending: 1980,
			commission: 270,
		});
		expect(
			(await admin.send(settings, "PUT", { revision: 2, policy })).statusCode,
		).toBe(200);
		const listing = (await client.send("experts")).json().experts[0];
		expect(listing).toMatchObject({
			id: expert.id,
			sponsoredUntil: expect.any(Number),
			reviews: [reviewData.review],
		});
		expect(listing).not.toHaveProperty("room");
		expect(JSON.stringify(listing)).not.toContain("Private test recap");
		expect((await call(client, "status")).json().summary).toMatchObject(
			summary,
		);
		await act(client, "dispute", { account: second });
		await act(expert, "evidence", { account: second });
		expect((await expert.send(path)).json().disputed).toBe(2250);
		const past = end - 72 * 3600000;
		await app.database
			.update(storedBookings)
			.set({ startsAt: new Date(past - 1800000), endsAt: new Date(past) })
			.where(eq(storedBookings.id, second));
		await act(admin, "resolve", { account: second, amount: 50 });
		expect((await expert.send(path)).json()).toMatchObject({
			available: 990,
			commission: 135,
		});
		const withdrawal = {
			account: "withdrawal",
			amount: 900,
			method: policy.finance.payoutMethods,
		};
		await act(expert, "request", withdrawal);
		await act(expert, "request", withdrawal, 409);
		const payout = (await expert.send(path)).json().items[0].account;
		await act(admin, "allow", { account: payout });
		expect((await expert.send(path)).json()).toMatchObject({
			available: 90,
			reserved: 900,
			paid: 0,
		});
		await act(admin, "paid", {
			account: payout,
			reference: "Test-transfer-01",
		});
		await act(
			admin,
			"paid",
			{ account: payout, reference: "Test-transfer-01" },
			409,
		);
		expect((await expert.send(path)).json()).toMatchObject({
			available: 90,
			reserved: 0,
			paid: 900,
		});
	} finally {
		await app.close();
	}
}, 90000);
