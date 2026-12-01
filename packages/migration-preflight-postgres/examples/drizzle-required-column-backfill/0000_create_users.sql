CREATE TABLE "users" ("id" text PRIMARY KEY NOT NULL, "email" text NOT NULL);
--> statement-breakpoint
CREATE TABLE "profiles" ("user_id" text PRIMARY KEY NOT NULL, "display_name" text NOT NULL);
