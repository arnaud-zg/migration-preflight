CREATE TABLE users (id text PRIMARY KEY, email text NOT NULL);
--> statement-breakpoint
CREATE TABLE profiles (user_id text PRIMARY KEY, display_name text NOT NULL);
