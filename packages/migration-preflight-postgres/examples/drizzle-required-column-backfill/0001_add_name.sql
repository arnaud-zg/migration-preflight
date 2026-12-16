ALTER TABLE "users" ADD COLUMN "name" text;
--> statement-breakpoint
-- ada@b.com becomes ada
UPDATE "users" SET "name" = split_part("email", '@', 1);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL;
