CREATE TABLE "profiles" (
  "user_id" text PRIMARY KEY NOT NULL REFERENCES "users"("id"),
  "display_name" text NOT NULL
);
