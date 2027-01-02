import { defaultPolicy, type Policy } from "@repo/contracts/marketplace";
import { desc } from "drizzle-orm";
import { policies } from "./db/marketplace-schema.ts";
import type { AppDatabase } from "./db/postgres.ts";
export async function currentPolicy(db: Pick<AppDatabase, "select">) {
	const [latest] = await db
		.select()
		.from(policies)
		.orderBy(desc(policies.revision))
		.limit(1);
	return latest
		? { ...latest, policy: { ...defaultPolicy, ...latest.policy } }
		: { policy: defaultPolicy, revision: 0 };
}
const legacyGroups = new Map([
	["Finance", "Finance and accounting"],
	...["Operations", "Leadership", "Marketing", "Strategy"].map(
		(name): [string, string] => [name, "Business and entrepreneurship"],
	),
] as [string, string][]);
export function directoryCategory(policy: Policy, name: string) {
	return (
		policy.categories.find((c) => c.name.toLowerCase() === name.toLowerCase())
			?.name ??
		legacyGroups.get(name) ??
		name
	);
}
export function categoryVisible(policy: Policy, name: string) {
	const group = directoryCategory(policy, name);
	return !policy.categories.some((c) => c.name === group && !c.active);
}
