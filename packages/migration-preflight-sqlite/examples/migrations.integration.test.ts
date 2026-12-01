// The test a project writes: copy this file, point fromFolder at your migrations, seed a few rows.
import { join } from "node:path";
import { sqlite } from "@migration-preflight/sqlite";
import { preflight } from "migration-preflight";
import { fromFolder } from "migration-preflight/sources";
import { describe, expect, it } from "vitest";

// In a project: fromFolder("drizzle"). Here the histories sit next to this file.
const history = (folder: string) => fromFolder(join(import.meta.dirname, folder));

const oneUser = { "0000_create_users": { users: [{ id: "u1", email: "ada@b.com" }] } };

describe("migrations keep the data already in production", () => {
  it("keeps every seeded user through the whole history", async () => {
    const run = await preflight({
      database: sqlite(),
      migrations: history("drizzle"),
      seeds: oneUser,
    });

    expect(await run.getRow("users", "u1")).toEqual({ id: "u1", email: "ada@b.com", bio: null });
  });

  it("names the migration that lost a user", async () => {
    const replay = preflight({
      database: sqlite(),
      migrations: history("drizzle-drops-users"),
      seeds: oneUser,
    });

    await expect(replay).rejects.toThrow(
      "users#u1, seeded after 0000_create_users, is gone after 0001_rebuild_users",
    );
  });

  it("names the migration and statement an existing user blocks", async () => {
    const replay = preflight({
      database: sqlite(),
      migrations: history("drizzle-required-column"),
      seeds: oneUser,
    });

    await expect(replay).rejects.toThrow(
      "0001_add_users_name failed on statement 2 of 4: NOT NULL constraint failed: __new_users.name",
    );
  });
});
