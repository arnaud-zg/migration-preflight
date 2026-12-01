CREATE TABLE __new_users (id text PRIMARY KEY, email text NOT NULL, name text NOT NULL);
--> statement-breakpoint
INSERT INTO __new_users (id, email, name)
  SELECT users.id, users.email, profiles.display_name
  FROM users LEFT JOIN profiles ON profiles.user_id = users.id;
--> statement-breakpoint
DROP TABLE users;
--> statement-breakpoint
ALTER TABLE __new_users RENAME TO users;
