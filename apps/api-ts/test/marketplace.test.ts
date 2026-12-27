import { defaultPolicy } from "@repo/contracts/marketplace";
import { expect, it } from "vitest";
import { availabilitySlots } from "../src/db/consultation-schema.js";
import { createTestApplication } from "./application.js";

it("reviews applications, blocks bypasses and locks booking prices and policy", async () => {
	const app = await createTestApplication({
		NODE_ENV: "development",
		MANUAL_EXPERT_REVIEW: "true",
		AUTH_BOOTSTRAP_ADMIN_EMAILS: "admin@example.test",
	});
	try {
		async function register(name: string, role = "client") {
			const response = await app.server.inject({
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
				id: response.json().user.id as string,
				send: (
					path: string,
					method: "GET" | "POST" | "PUT" | "PATCH" = "GET",
					payload?: Record<string, unknown>,
				) =>
					app.server.inject({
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
		const policy = { ...defaultPolicy, commission: 12, reschedules: 0 };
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
	} finally {
		await app.close();
	}
}, 90000);
