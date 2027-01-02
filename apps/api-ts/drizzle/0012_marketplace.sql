CREATE TABLE "expert_applications" (
	"revision" serial PRIMARY KEY NOT NULL,
	"expert_id" text NOT NULL,
	"details" jsonb NOT NULL,
	"actor" text NOT NULL,
	"state" text NOT NULL,
	"reason" text NOT NULL,
	"review" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "platform_policies" (
	"revision" integer PRIMARY KEY NOT NULL,
	"policy" jsonb NOT NULL,
	"actor" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "terms" jsonb;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "reschedules" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "experts" ADD COLUMN "services" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "experts" ADD COLUMN "credentials_checked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "experts" ADD COLUMN "languages" text;--> statement-breakpoint
ALTER TABLE "experts" ADD COLUMN "location" text;--> statement-breakpoint
ALTER TABLE "expert_applications" ADD CONSTRAINT "expert_applications_expert_id_user_id_fk" FOREIGN KEY ("expert_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expert_applications" ADD CONSTRAINT "expert_applications_actor_user_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_policies" ADD CONSTRAINT "platform_policies_actor_user_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "application_latest_idx" ON "expert_applications" USING btree ("expert_id","revision");