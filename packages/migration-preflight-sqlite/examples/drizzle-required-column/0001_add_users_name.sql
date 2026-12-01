CREATE TABLE __new_users (id text PRIMARY KEY, email text NOT NULL, name text NOT NULL);
--> statement-breakpoint
INSERT INTO __new_users (id, email) SELECT id, email FROM users;
--> statement-breakpoint
DROP TABLE users;
--> statement-breakpoint
ALTER TABLE __new_users RENAME TO users;
