import { join } from "node:path";
import type { SqlRow, SqlStatement } from "migration-preflight";
import { PGlite } from "@electric-sql/pglite";
import { createPgliteMigrationDatabase } from "@migration-preflight/postgres";
import { MigrationChain, renderInsert } from "migration-preflight";
import { drizzleFileSource } from "migration-preflight/sources";

// drizzle-required-column/0001 adds a required column with no default: fine on an empty table only.
// drizzle-required-column-backfill/0001 adds it nullable, backfills it, then makes it required.
const blocked = join(import.meta.dirname, "drizzle-required-column");
const backfilled = join(import.meta.dirname, "drizzle-required-column-backfill");

const oneUser = new Map<string, readonly SqlStatement[]>([
  [
    "0000_create_users",
    [{ sql: renderInsert("users", { id: "u1", email: "ada@b.com" }), params: [] }],
  ],
]);

/** Replays a history on Postgres, with one existing user when `withUser` is true, and reads u1 back. */
const replay = async (folder: string, withUser: boolean): Promise<SqlRow | undefined> => {
  const client = new PGlite();
  try {
    const chain = new MigrationChain(
      createPgliteMigrationDatabase(client),
      drizzleFileSource(folder),
    );
    await chain.applyAll((migration) => (withUser ? (oneUser.get(migration.tag) ?? []) : []));
    return await chain.getRow("users", "u1");
  } finally {
    await client.close();
  }
};

/** The required column with no default: rejects as soon as one user exists. */
export const applyAddRequiredColumn = async (withUser: boolean): Promise<void> => {
  await replay(blocked, withUser);
};

/** The same column added nullable, backfilled, then required: returns the existing user after it. */
export const applyBackfilledColumn = (): Promise<SqlRow | undefined> => replay(backfilled, true);
