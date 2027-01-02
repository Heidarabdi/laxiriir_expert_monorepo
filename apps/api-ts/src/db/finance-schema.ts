import type { Entry } from "@repo/contracts/finance";
import {
	index,
	jsonb,
	pgTable,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
export const financeEntries = pgTable(
	"finance_entries",
	{
		id: serial("id").primaryKey(),
		account: text("account").notNull(),
		actor: text("actor").notNull(),
		entry: jsonb("entry").$type<Entry>().notNull(),
		reference: text("reference").unique(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(t) => [index("finance_account_idx").on(t.account, t.id)],
);
