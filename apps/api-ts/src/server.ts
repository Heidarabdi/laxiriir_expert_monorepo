import path from "node:path";
import { fileURLToPath } from "node:url";
import autoload from "@fastify/autoload";
import websocket from "@fastify/websocket";
import Fastify, { LogController } from "fastify";
import { AlertHub } from "./alerts.ts";
import type { AppOptions } from "./app-options.js";
import { LiveRooms, realtime } from "./realtime.ts";

export type BuildServerOptions = AppOptions;

export function buildServer({
	auth,
	config,
	database,
	logger,
}: BuildServerOptions) {
	const sourceDirectory = fileURLToPath(new URL(".", import.meta.url));
	const server = Fastify({
		bodyLimit: 1_048_576,
		forceCloseConnections: "idle",
		logController: new LogController({ disableRequestLogging: true }),
		logger: logger ?? config.LOG_LEVEL !== "silent",
		onConstructorPoisoning: "error",
		onProtoPoisoning: "error",
		requestTimeout: 120_000,
		return503OnClosing: true,
		trustProxy: config.TRUST_PROXY,
	});
	server.addHook("onSend", async (request, reply, payload) => {
		if (request.url.startsWith("/api/"))
			reply.header("Cache-Control", "private, no-store");
		return payload;
	});
	if (config.PUBLIC_PREVIEW) {
		const publicRoutes = new Set([
			"/health",
			"/api/v1/ping",
			"/api/v1/experts",
			"/api/v1/experts/:id/availability",
		]);
		server.addHook("onRequest", async (request, reply) => {
			const route = request.routeOptions.url?.replace(/\/$/, "") ?? "";
			if (
				(request.method === "GET" || request.method === "HEAD") &&
				publicRoutes.has(route)
			)
				return;
			const statusCode = route === "/api/v1/me" ? 401 : 403;
			return reply
				.code(statusCode)
				.send({ statusCode, message: "Public preview is read-only." });
		});
	}

	server.addHook("onResponse", async (request, reply) => {
		const responseTime = Math.round(reply.elapsedTime);
		// Raw URLs and error messages can include reset tokens and account identifiers.
		const route = request.routeOptions.url ?? "<unmatched>";
		const context = {
			method: request.method,
			responseTime,
			statusCode: reply.statusCode,
			url: route,
		};
		const message = `${request.method} ${route} → ${reply.statusCode} (${responseTime} ms)`;

		if (reply.statusCode >= 500) {
			request.log.error(context, message);
			return;
		}
		if (reply.statusCode >= 400) {
			request.log.warn(context, message);
			return;
		}
		request.log.info(context, message);
	});

	server.decorate("alerts", new AlertHub());
	server.decorate("liveRooms", new LiveRooms());
	server.register(websocket, {
		options: { maxPayload: 96000, perMessageDeflate: false },
	});
	server.register(autoload, {
		dir: path.join(sourceDirectory, "plugins"),
		forceESM: true,
		options: { auth, config, database },
	});
	server.register(autoload, {
		autoHooks: true,
		cascadeHooks: true,
		dir: path.join(sourceDirectory, "routes"),
		forceESM: true,
		routeParams: true,
	});

	server.register(realtime, { auth, config, database });
	return server;
}
