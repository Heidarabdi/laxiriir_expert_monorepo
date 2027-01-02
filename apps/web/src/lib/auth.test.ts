import type { CurrentUserResponse } from "@repo/contracts/auth";
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { getAuthRedirectPath, getRoleHomePath, userHasRole } from "./auth";
import {
	currentUserQueryKey,
	forgetWorkspace,
	replaceSession,
} from "./session-cache";

function user(
	overrides: Partial<CurrentUserResponse> = {},
): CurrentUserResponse {
	return {
		allowedAreas: ["client"],
		displayName: "Test User",
		email: "user@example.com",
		emailVerified: true,
		expertStatus: "not_applicable",
		primaryRole: "client",
		userId: "user-1",
		...overrides,
	};
}

describe("web role routing", () => {
	it("routes each verified role to its workspace", () => {
		expect(getRoleHomePath(user())).toBe("/client");
		expect(getRoleHomePath(user({ primaryRole: "admin" }))).toBe("/admin");
		expect(
			getRoleHomePath(
				user({ expertStatus: "approved", primaryRole: "expert" }),
			),
		).toBe("/expert");
		expect(
			getRoleHomePath(
				user({ expertStatus: "pending_review", primaryRole: "expert" }),
			),
		).toBe("/expert/pending");
	});

	it("sends unverified users to email verification", () => {
		expect(getAuthRedirectPath(user({ emailVerified: false }))).toBe(
			"/verify-email",
		);
	});

	it("checks role access without trusting the route", () => {
		expect(userHasRole(user(), ["client"])).toBe(true);
		expect(userHasRole(user(), ["admin", "expert"])).toBe(false);
	});
});

describe("workspace isolation", () => {
	it("clears fresh account data on sign-out and identity changes", async () => {
		const cache = new QueryClient({
			defaultOptions: { queries: { staleTime: 30000 } },
		});
		await replaceSession(cache, user());
		const inbox = ["workspace", "conversations"];
		cache.setQueryData(inbox, ["test thread"]);
		forgetWorkspace(cache, user());
		expect(cache.getQueryData(inbox)).toBeDefined();
		await replaceSession(cache, user({ userId: "other" }));
		expect(cache.getQueryData(inbox)).toBeUndefined();
		cache.setQueryData(["bookings"], ["test booking"]);
		await replaceSession(cache, null);
		expect(cache.getQueryData(currentUserQueryKey)).toBeNull();
		expect(cache.getQueryData(["bookings"])).toBeUndefined();
	});
	it("drops admin data when a role changes and cancels obsolete reads", async () => {
		const cache = new QueryClient();
		await replaceSession(cache, user({ primaryRole: "admin" }));
		cache.setQueryData(["auth", "admin-users"], ["private"]);
		let finish!: () => void;
		const pending = cache
			.fetchQuery({
				queryKey: ["inbox"],
				queryFn: () =>
					new Promise<string>((resolve) => {
						finish = () => resolve("old account");
					}),
			})
			.catch(() => null);
		await replaceSession(cache, user());
		finish();
		await pending;
		expect(cache.getQueryData(["inbox"])).toBeUndefined();
		expect(cache.getQueryData(["auth", "admin-users"])).toBeUndefined();
		cache.clear();
	});
});
