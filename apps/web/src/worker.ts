import server from "@tanstack/react-start/server-entry";

export default {
	async fetch(request: Request) {
		const url = new URL(request.url);
		if (!url.pathname.startsWith("/api/")) return server.fetch(request);

		const origin = import.meta.env.VITE_RENDER_ORIGIN;
		if (import.meta.env.MODE === "sandbox") {
			if (
				!/^https:\/\/laxiriir-dev(-pr-[1-9]\d*)?\.onrender\.com$/.test(origin)
			) {
				return new Response("Missing test API", { status: 503 });
			}
			const target = new URL(origin);
			target.pathname = url.pathname;
			target.search = url.search;
			const upstream = new Request(target, request);
			// Only translate same-origin requests from this account's numbered PRs.
			if (
				/^pr-[1-9]\d*-laxiriir-expert\.xxyzz\.workers\.dev$/.test(url.hostname) &&
				request.headers.get("origin") === url.origin
			) {
				upstream.headers.set("origin", origin);
			}
			for (const key of [
				"host",
				"forwarded",
				"x-forwarded-host",
				"x-forwarded-for",
			]) {
				upstream.headers.delete(key);
			}
			return fetch(upstream, { redirect: "manual" });
		}
		if (!origin || !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin)) {
			return Response.json({ message: "API unavailable" }, { status: 503 });
		}
		if (
			request.method !== "GET" ||
			!/^\/api\/v1\/(ping|experts(\/[^/]+\/availability)?)$/.test(url.pathname)
		) {
			return Response.json(
				{ message: "Public preview is read-only." },
				{ status: 403 },
			);
		}
		// Never forward browser credentials to the public preview service.
		return fetch(origin + url.pathname, { redirect: "manual" });
	},
};
