// A fuller history: three related tables, a key that is not `id`, a backfill and a unique index.
// Shared seeds describe production once; each test changes only what it is about.
import { join } from "node:path";
import type { Seeds } from "migration-preflight";
import { postgres } from "@migration-preflight/postgres";
import { preflight } from "migration-preflight";
import { fromFolder } from "migration-preflight/sources";
import { describe, expect, it } from "vitest";

const migrations = fromFolder(join(import.meta.dirname, "drizzle-blog"));

// profiles is keyed by user_id, so preflight finds its rows by that column.
const keys = { profiles: "user_id" };

// Production as it is today: two users with profiles, and their posts.
const production = {
  "0000_create_users": {
    users: [
      { id: "u1", email: "ada@b.com" },
      { id: "u2", email: "grace@b.com" },
    ],
  },
  "0001_create_profiles": {
    profiles: [
      { user_id: "u1", display_name: "Ada Lovelace" },
      { user_id: "u2", display_name: "Grace Hopper" },
    ],
  },
  "0002_create_posts": {
    posts: [
      { id: 1, author_id: "u1", title: "Notes on the Analytical Engine" },
      { id: 2, author_id: "u2", title: "The first bug" },
    ],
  },
} satisfies Seeds;

const replay = (seeds: Seeds) => preflight({ database: postgres(), migrations, seeds, keys });

describe("the blog history keeps production data", () => {
  it("fills each user's new name from their profile", async () => {
    const run = await replay(production);

    expect(await run.getRow("users", "u1")).toEqual({
      id: "u1",
      email: "ada@b.com",
      name: "Ada Lovelace",
    });
  });

  it("keeps every post attached to its author", async () => {
    const run = await replay(production);

    const posts = await run.query(
      `SELECT users.name, posts.title FROM posts JOIN users ON users.id = posts.author_id
       ORDER BY posts.id`,
    );

    expect(posts).toEqual([
      { name: "Ada Lovelace", title: "Notes on the Analytical Engine" },
      { name: "Grace Hopper", title: "The first bug" },
    ]);
  });

  it("is blocked by a user without a profile, at the step that makes name required", async () => {
    const withoutProfile = {
      ...production,
      "0001_create_profiles": {
        profiles: [{ user_id: "u1", display_name: "Ada Lovelace" }],
      },
    };

    await expect(replay(withoutProfile)).rejects.toThrow(
      '0003_add_users_name failed on statement 3 of 3: column "name" of relation "users" contains null values',
    );
  });

  it("is blocked by two emails that differ only in case, at the unique index", async () => {
    const sameEmail = {
      ...production,
      "0000_create_users": {
        users: [
          { id: "u1", email: "ada@b.com" },
          { id: "u2", email: "ADA@b.com" },
        ],
      },
    };

    await expect(replay(sameEmail)).rejects.toThrow(
      /0004_add_users_email_unique failed on statement 1 of 1: could not create unique index[\s\S]*seeded rows in place: users \(2\), profiles \(2\), posts \(2\)/,
    );
  });

  it("points a mistyped seed tag at the one it meant", async () => {
    const typo = { "0002_create_post": production["0002_create_posts"] };

    await expect(replay(typo)).rejects.toThrow(
      'seed tag "0002_create_post" matches no migration. Did you mean "0002_create_posts"?',
    );
  });
});
