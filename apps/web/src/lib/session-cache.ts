import type { CurrentUserResponse } from "@repo/contracts/auth";
import type { QueryClient } from "@tanstack/react-query";

export const currentUserQueryKey = ["auth", "current-user"] as const;

// Booking, inbox and admin queries have shared keys. Discard them before
// rendering another account, including after a session change in a second tab.
export function forgetWorkspace(
	cache: QueryClient,
	next: CurrentUserResponse | null,
) {
	const before = cache.getQueryData<CurrentUserResponse | null>(
		currentUserQueryKey,
	);
	if (
		before?.userId === next?.userId &&
		before?.primaryRole === next?.primaryRole &&
		before?.expertStatus === next?.expertStatus &&
		before?.emailVerified === next?.emailVerified
	)
		return;
	const current = cache
		.getQueryCache()
		.find({ queryKey: currentUserQueryKey, exact: true });
	cache.removeQueries({ predicate: (q) => q !== current });
	cache.getMutationCache().clear();
}
export async function replaceSession(
	cache: QueryClient,
	user: CurrentUserResponse | null,
) {
	await cache.cancelQueries({ queryKey: currentUserQueryKey, exact: true });
	forgetWorkspace(cache, user);
	cache.setQueryData(currentUserQueryKey, user);
}
