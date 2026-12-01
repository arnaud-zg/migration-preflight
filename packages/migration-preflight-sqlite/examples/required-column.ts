import { join } from "node:path";
import type { SqlRow, SqlStatement } from "migration-preflight";
import { createNodeSqliteMigrationDatabase } from "@migration-preflight/sqlite";
import { MigrationChain, renderInsert } from "migration-preflight";
import { drizzleFileSource } from "migration-preflight/sources";

// SQLite can't add a NOT NULL column without a default, so 0001 rebuilds the table with it.
// drizzle-required-column copies the rows without a name: fine on an empty table only.
// drizzle-required-column-backfill fills the name while copying them.
const blocked = join(import.meta.dirname, "drizzle-required-column");
const backfilled = join(import.meta.dirname, "drizzle-required-column-backfill");

const oneUser = new Map<string, readonly SqlStatement[]>([
  [
    "0000_create_users",
    [{ sql: renderInsert("users", { id: "u1", email: "ada@b.com" }), params: [] }],
  ],
]);

/** Replays a history on SQLite, with one existing user when `withUser` is true, and reads u1 back. */
const replay = async (folder: string, withUser: boolean): Promise<SqlRow | undefined> => {
  const chain = new MigrationChain(createNodeSqliteMigrationDatabase(), drizzleFileSource(folder));
  await chain.applyAll((migration) => (withUser ? (oneUser.get(migration.tag) ?? []) : []));
  return await chain.getRow("users", "u1");
};

/** The required column with no value for existing rows: rejects as soon as one user exists. */
export const applyAddRequiredColumn = async (withUser: boolean): Promise<void> => {
  await replay(blocked, withUser);
};

/** The same column, backfilled while the rows are copied: returns the existing user after it. */
export const applyBackfilledColumn = (): Promise<SqlRow | undefined> => replay(backfilled, true);
