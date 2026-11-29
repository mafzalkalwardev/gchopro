ALTER TABLE "rate_limit_policies" ALTER COLUMN "window_start" SET DEFAULT '00:00:00';--> statement-breakpoint
ALTER TABLE "rate_limit_policies" ALTER COLUMN "window_end" SET DEFAULT '24:00:00';--> statement-breakpoint
ALTER TABLE "devices" ADD COLUMN "notify_email" text;--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "shortcut_handed_at" timestamp with time zone;