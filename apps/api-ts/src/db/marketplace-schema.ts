import type { Application, Policy, Review } from "@repo/contracts/marketplace";
import {
	index,
	integer,
	jsonb,
	pgTable,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema.ts";

export const policies = pgTable("platform_policies", {
	revision: integer("revision").primaryKey(),
	policy: jsonb("policy").$type<Policy>().notNull(),
	actor: text("actor")
		.notNull()
		.references(() => user.id),
	createdAt: timestamp("created_at", { withTimezone: true })
		.defaultNow()
		.notNull(),
});
export const applications = pgTable(
	"expert_applications",
	{
		revision: serial("revision").primaryKey(),
		expertId: text("expert_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		details: jsonb("details").$type<Application>().notNull(),
		actor: text("actor")
			.notNull()
			.references(() => user.id),
		state: text("state").$type<"submitted" | Review["decision"]>().notNull(),
		reason: text("reason").notNull(),
		review: jsonb("review").$type<Review>(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(t) => [index("application_latest_idx").on(t.expertId, t.revision)],
);
