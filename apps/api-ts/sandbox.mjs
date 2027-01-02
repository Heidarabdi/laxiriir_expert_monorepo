// Separate entry point for the hosted test site. Never load the regular .env files.
import { createAuth } from "./dist/auth/factory.js";
import { readApiConfig } from "./dist/config.js";
import { createPostgresDatabase } from "./dist/db/postgres.js";
import { buildServer } from "./dist/server.js";

const origin = process.env.RENDER_EXTERNAL_URL;
const previewOrigin = "https://dev-laxiriir-expert.xxyzz.workers.dev";
const connection = new URL(process.env.SANDBOX_DATABASE_URL);
if (
	!/^https:\/\/laxiriir-dev(-pr-[1-9]\d*)?\.onrender\.com$/.test(origin) ||
	connection.pathname !== "/laxiriir_dev" ||
	connection.username !== "laxiriir_dev" ||
	!connection.hostname.endsWith(".neon.tech") ||
	!process.env.SANDBOX_SECRET
)
	throw new Error("Expected the isolated Render service and Neon dev database");

// Explicit development policy grants test accounts access without email delivery.
const config = readApiConfig({
	NODE_ENV: "development",
	MANUAL_EXPERT_REVIEW: "true",
	BETTER_AUTH_SECRET: process.env.SANDBOX_SECRET,
	BETTER_AUTH_URL: origin,
	TRUSTED_ORIGINS: [origin, previewOrigin].join(","),
	PORT: process.env.PORT,
	DATABASE_URL: connection.href,
	SEED_DEVELOPMENT_DATA: "false",
	LOG_LEVEL: "silent",
});
const database = createPostgresDatabase(config.DATABASE_URL);
const auth = createAuth(database.db, config);
const server = buildServer({ auth, database: database.db, config });
server.addHook("onClose", async () => database.close());
server.addHook("onRequest", async (request, reply) => {
	reply.header("X-Robots-Tag", "noindex, nofollow");
	reply.header("Cache-Control", "private, no-store");
	if (
		!["GET", "HEAD"].includes(request.method) &&
		!config.TRUSTED_ORIGINS.includes(request.headers.origin)
	) {
		return reply
			.code(403)
			.send({ message: "Use the test site for this request." });
	}
	if (
		request.routeOptions.url === "/api/auth/*" &&
		![
			"/api/auth/sign-up/email",
			"/api/auth/sign-in/email",
			"/api/auth/sign-out",
			"/api/auth/get-session",
		].includes(request.url)
	) {
		return reply
			.code(403)
			.send({ message: "Email features are unavailable on the test site." });
	}
});
server.addHook("preValidation", async (request, reply) => {
	if (
		request.url === "/api/auth/sign-up/email" &&
		!/^[a-z0-9._+-]+@example\.test$/i.test(request.body?.email)
	) {
		return reply
			.code(400)
			.send({ message: "Use a test address like alex@example.test." });
	}
});
if (process.argv.includes("--check")) {
	const { strict: assert } = await import("node:assert");
	try {
		assert.equal((await server.inject("/health")).statusCode, 200);
		for (const [path, status] of [
			["sign-up/email", 400],
			["request-password-reset", 403],
		]) {
			const result = await server.inject({
				method: "POST",
				url: "/api/auth/" + path,
				headers: { origin },
				payload: { email: "not-a-test@example.com" },
			});
			assert.equal(result.statusCode, status);
		}
	} finally {
		await server.close();
	}
} else {
	await server.listen({ host: config.HOST, port: config.PORT });
}
