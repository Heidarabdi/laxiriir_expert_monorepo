import { afterEach, describe, expect, it } from "vitest";
import { buildServer } from "../src/server.js";
import { createTestConfig } from "./helpers.js";

const servers: Array<ReturnType<typeof buildServer>> = [];

it("limits public previews to browsing, even on the direct service URL", async () => {
	const server = buildServer({
		config: createTestConfig({ PUBLIC_PREVIEW: "true" }),
	});
	servers.push(server);
	expect((await server.inject("/health")).statusCode).toBe(200);
	for (const url of [
		"/api/auth/sign-in/email",
		"/api/auth/sign-up/email",
		"/api/auth/request-password-reset",
		"/api/v1/bookings",
		"/api/v1/experts",
	]) {
		expect((await server.inject({ method: "POST", url })).statusCode).toBe(403);
	}
	for (const url of [
		"/documentation/json",
		"/api/v1/client/bookings",
		"/api/v1/admin/users",
		"/api/auth/get-session",
	]) {
		expect((await server.inject(url)).statusCode).toBe(403);
	}
});

afterEach(async () => {
	await Promise.all(servers.splice(0).map((server) => server.close()));
});

describe("GET /health", () => {
	it("reports the same healthy contract as the current API", async () => {
		const server = buildServer({
			config: createTestConfig(),
		});
		servers.push(server);

		const response = await server.inject({
			method: "GET",
			url: "/health",
		});

		expect(response.statusCode).toBe(200);
		expect(response.json()).toEqual({
			env: "test",
			status: "ok",
		});
	});
});

describe("GET /api/v1/ping", () => {
	it("preserves the current API ping contract", async () => {
		const server = buildServer({
			config: createTestConfig(),
		});
		servers.push(server);

		const response = await server.inject({
			method: "GET",
			url: "/api/v1/ping",
		});

		expect(response.statusCode).toBe(200);
		expect(response.json()).toEqual({
			message: "pong",
		});
	});
});

describe("unknown routes", () => {
	it("returns the shared JSON error contract", async () => {
		const server = buildServer({
			config: createTestConfig(),
		});
		servers.push(server);

		const response = await server.inject({
			method: "GET",
			url: "/missing",
		});

		expect(response.statusCode).toBe(404);
		expect(response.json()).toEqual({
			error: "Not Found",
			message: "Route GET /missing not found",
			statusCode: 404,
		});
	});
});

describe("OpenAPI", () => {
	it("publishes the migrated HTTP interface", async () => {
		const server = buildServer({
			config: createTestConfig(),
		});
		servers.push(server);

		const response = await server.inject({
			method: "GET",
			url: "/documentation/json",
		});

		expect(response.statusCode).toBe(200);
		expect(response.json()).toMatchObject({
			info: {
				title: "Laxiriir Expert API",
			},
			paths: {
				"/api/v1/ping": {},
				"/health": {},
			},
		});
	});
});
