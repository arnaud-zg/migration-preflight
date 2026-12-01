CREATE TABLE "posts" (
  "id" integer PRIMARY KEY NOT NULL,
  "author_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "title" text NOT NULL
);
