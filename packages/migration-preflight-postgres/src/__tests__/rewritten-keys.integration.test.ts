import { preflight } from "migration-preflight";
import { describe, expect, it } from "vitest";

import { postgres } from "../index";

// Postgres may hand a key back in another form than the seed wrote it.
describe("a seeded key Postgres writes in its own form", () => {
  it.each([
    ["uuid", "A0EEBC99-9C0B-4EF8-BB6D-6BB9BD380A11"],
    ["numeric(10, 2)", 1],
    ["char(5)", "fr"],
    ["timestamptz", "2026-01-01T00:00:00Z"],
  ])("is still found when the column is a %s", async (type, id) => {
    const migrations = [
      { idx: 0, tag: "0000_create", sql: `CREATE TABLE items (id ${type} PRIMARY KEY)` },
      { idx: 1, tag: "0001_bio", sql: "ALTER TABLE items ADD COLUMN bio text" },
    ];
    const seeds = { "0000_create": { items: [{ id }] } };

    const run = await preflight({ database: postgres(), migrations, seeds });

    expect(await run.hasRow("items", id)).toBe(true);
  });

  it("is still reported once a migration deletes it", async () => {
    const id = "A0EEBC99-9C0B-4EF8-BB6D-6BB9BD380A11";
    const migrations = [
      { idx: 0, tag: "0000_create", sql: "CREATE TABLE items (id uuid PRIMARY KEY)" },
      { idx: 1, tag: "0001_clean", sql: "DELETE FROM items" },
    ];

    await expect(
      preflight({
        database: postgres(),
        migrations,
        seeds: { "0000_create": { items: [{ id }] } },
      }),
    ).rejects.toThrow(`items#${id}, seeded after 0000_create, is gone after 0001_clean`);
  });
});
