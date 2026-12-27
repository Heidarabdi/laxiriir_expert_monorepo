import { desc, like } from "drizzle-orm";
import { financeEntries } from "./db/finance-schema.ts";
import type { AppDatabase } from "./db/postgres.ts";
export async function promotions(db: Pick<AppDatabase, "selectDistinctOn">) {
	return db
		.selectDistinctOn([financeEntries.account])
		.from(financeEntries)
		.where(like(financeEntries.account, "sponsor:%"))
		.orderBy(financeEntries.account, desc(financeEntries.id));
}
export function placement(
	row: Awaited<ReturnType<typeof promotions>>[number],
	now: number,
) {
	return row.entry.action === "sponsorApprove" && row.entry.end > now;
}
