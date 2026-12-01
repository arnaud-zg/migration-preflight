import { join } from "node:path";
import type { SqlStatement } from "migration-preflight";
import { PGlite } from "@electric-sql/pglite";
import { createPgliteMigrationDatabase } from "@migration-preflight/postgres";
import { MigrationChain, renderInsert } from "migration-preflight";
import { drizzleFileSource } from "migration-preflight/sources";

// 0001_add_users_name adds a required column with no default: fine on an empty table only.
const migrationsFolder = join(import.meta.dirname, "drizzle-required-column");

const oneUser = new Map<string, readonly SqlStatement[]>([
  [
    "0000_create_users",
    [{ sql: renderInsert("users", { id: "u1", email: "a@b.com" }), params: [] }],
  ],
]);

/** Replays the history on Postgres, with one existing user when `withUser` is true. */
export const applyAddRequiredColumn = async (withUser: boolean): Promise<void> => {
  const client = new PGlite();
  try {
    const chain = new MigrationChain(
      createPgliteMigrationDatabase(client),
      drizzleFileSource(migrationsFolder),
    );
    await chain.applyAll((migration) => (withUser ? (oneUser.get(migration.tag) ?? []) : []));
  } finally {
    await client.close();
  }
};
