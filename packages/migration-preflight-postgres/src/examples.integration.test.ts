import { describe, expect, it } from "vitest";

import { applyWithDrizzle, seedSurvivesWithTrigram } from "../examples/extensions";
import { applyAddRequiredColumn, applyBackfilledColumn } from "../examples/required-column";

// The docs link these files, so each one runs here as a project would run it.
describe("the examples the docs show", () => {
  it("extensions: a seed survives a history that needs pg_trgm, on a client that loads it", async () => {
    expect(await seedSurvivesWithTrigram()).toBe(true);
  });

  it("extensions: Drizzle's own migrator applies that history on a client that loads it", async () => {
    await expect(applyWithDrizzle()).resolves.toBeUndefined();
  });

  it("required-column: drizzle-required-column/0001_add_users_name applies to an empty table", async () => {
    await expect(applyAddRequiredColumn(false)).resolves.toBeUndefined();
  });

  it("required-column: the same migration is blocked by one existing user", async () => {
    await expect(applyAddRequiredColumn(true)).rejects.toThrow(
      'column "name" of relation "users" contains null values',
    );
  });

  it("required-column: added nullable, backfilled from profiles, then required, it applies with the real name", async () => {
    expect(await applyBackfilledColumn()).toEqual({
      id: "u1",
      email: "ada@b.com",
      name: "Ada Lovelace",
    });
  });
});
