CREATE TABLE "user_lines" (
  "id" uuid PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id"),
  "sim_id" uuid NOT NULL REFERENCES "sims"("id"),
  "position" smallint NOT NULL,
  "daily_cap" integer NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "user_lines_position" CHECK ("position" >= 1 AND "position" <= 4),
  CONSTRAINT "user_lines_cap" CHECK ("daily_cap" >= 1 AND "daily_cap" <= 100000)
);--> statement-breakpoint
CREATE UNIQUE INDEX "user_lines_sim_unique" ON "user_lines" ("sim_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_lines_user_position" ON "user_lines" ("user_id", "position");--> statement-breakpoint
INSERT INTO "user_lines" ("id", "user_id", "sim_id", "position", "daily_cap")
SELECT gen_random_uuid(), "users"."id", "users"."sim_id", 1, COALESCE("rate_limit_policies"."per_day", 300)
FROM "users"
LEFT JOIN "rate_limit_policies" ON "rate_limit_policies"."id" = "users"."rate_limit_policy_id"
WHERE "users"."sim_id" IS NOT NULL AND "users"."role" = 'user';
