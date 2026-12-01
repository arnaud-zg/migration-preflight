import type { SqlStatement } from "migration-preflight";
import { createNodeSqliteMigrationDatabase } from "@migration-preflight/sqlite";
import { MigrationChain, renderInsert } from "migration-preflight";
import { drizzleFileSource } from "migration-preflight/sources";

// Two users who share an email: valid today, but not once a migration makes email unique.
const seedsByTag = new Map<string, readonly SqlStatement[]>([
  [
    "0000_create_users",
    [
      { sql: renderInsert("users", { id: "u1", email: "a@b.com" }), params: [] },
      { sql: renderInsert("users", { id: "u2", email: "a@b.com" }), params: [] },
    ],
  ],
]);

/** Replays a Drizzle `out/` folder on SQLite with existing users in place; rejects if a migration can't apply to them. */
export const applyWithExistingUsers = async (migrationsFolder: string): Promise<void> => {
  const chain = new MigrationChain(
    createNodeSqliteMigrationDatabase(),
    drizzleFileSource(migrationsFolder),
  );
  await chain.applyAll((migration) => seedsByTag.get(migration.tag) ?? []);
};
