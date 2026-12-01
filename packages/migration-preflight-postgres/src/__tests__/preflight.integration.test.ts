import type { Migration } from "migration-preflight";
import { preflight } from "migration-preflight";
import { describe, expect, it } from "vitest";

import { postgres } from "../index";

const history = (...sqls: string[]): Migration[] =>
  sqls.map((sql, idx) => ({ idx, tag: `000${idx}_step`, sql }));

const createUsers = 'CREATE TABLE "users" ("id" text PRIMARY KEY, "email" text)';
const oneUser = { "0000_step": { users: [{ id: "u1", email: "a@b.com" }] } };

// A failed query aborts a Postgres transaction; these prove the row checks never leave it aborted.
describe("preflight on Postgres", () => {
  it("keeps replaying while a seeded table is renamed away and back", async () => {
    const migrations = history(
      createUsers,
      'ALTER TABLE "users" RENAME TO "people"',
      'ALTER TABLE "people" RENAME TO "users"',
    );

    const run = await preflight({ database: postgres(), migrations, seeds: oneUser });

    expect(await run.hasRow("users", "u1")).toBe(true);
  });

  it("reports the seeded rows of a table that is gone after the last migration", async () => {
    const migrations = history(createUsers, 'DROP TABLE "users"');

    await expect(preflight({ database: postgres(), migrations, seeds: oneUser })).rejects.toThrow(
      'table "users" can\'t be read after the last migration (relation "users" does not exist), so its seeded rows are lost: u1',
    );
  });

  it("quotes a table named after a reserved word", async () => {
    const migrations = history('CREATE TABLE "user" ("id" text PRIMARY KEY)');

    const run = await preflight({
      database: postgres(),
      migrations,
      seeds: { "0000_step": { user: [{ id: "u1" }] } },
    });

    expect(await run.getRow("user", "u1")).toEqual({ id: "u1" });
  });
});
