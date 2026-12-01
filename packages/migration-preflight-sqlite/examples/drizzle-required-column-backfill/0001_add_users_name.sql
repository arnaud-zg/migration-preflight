CREATE TABLE __new_users (id text PRIMARY KEY, email text NOT NULL, name text NOT NULL);
--> statement-breakpoint
INSERT INTO __new_users (id, email, name)
  SELECT id, email, substr(email, 1, instr(email, '@') - 1) FROM users;
--> statement-breakpoint
DROP TABLE users;
--> statement-breakpoint
ALTER TABLE __new_users RENAME TO users;
