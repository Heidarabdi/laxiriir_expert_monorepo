CREATE TABLE "finance_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"account" text NOT NULL,
	"actor" text NOT NULL,
	"entry" jsonb NOT NULL,
	"reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "finance_entries_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
CREATE INDEX "finance_account_idx" ON "finance_entries" USING btree ("account","id");