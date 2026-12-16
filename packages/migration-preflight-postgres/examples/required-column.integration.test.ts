// A migration that makes `name` required: blocked by the users already there, then rewritten to pass.
import { join } from "node:path";
import { postgres } from "@migration-preflight/postgres";
import { preflight } from "migration-preflight";
import { fromFolder } from "migration-preflight/sources";
import { describe, expect, it } from "vitest";

// Both folders hold the same history; only 0001_add_name.sql differs.
const broken = join(import.meta.dirname, "drizzle-required-column");
const rewritten = join(import.meta.dirname, "drizzle-required-column-backfill");

describe("the rewritten migration: add the column, fill it, then make it required", () => {
  it("every user has a name", async () => {
    const run = await preflight({
      database: postgres(),
      migrations: fromFolder(rewritten),
      seeds: {
        // Ada signs up before the name exists
        "0000_create_users": { users: [{ id: "u1", email: "ada@b.com" }] },
        // Bob signs up after, with a name
        "0001_add_name": { users: [{ id: "u2", email: "bob@b.com", name: "Bob" }] },
      },
    });

    expect(await run.getRow("users", "u1")).toMatchObject({ name: "ada" });
    expect(await run.getRow("users", "u2")).toMatchObject({ name: "Bob" });
  });
});

describe("the broken migration: a required column with no default", () => {
  it("applies to an empty database", async () => {
    await expect(
      preflight({ database: postgres(), migrations: fromFolder(broken) }),
    ).resolves.toBeDefined();
  });

  it("is blocked by one existing user", async () => {
    await expect(
      preflight({
        database: postgres(),
        migrations: fromFolder(broken),
        seeds: { "0000_create_users": { users: [{ id: "u1", email: "ada@b.com" }] } },
      }),
    ).rejects.toThrow(
      '0001_add_name failed on statement 1 of 1: column "name" of relation "users" contains null values',
    );
  });
});
