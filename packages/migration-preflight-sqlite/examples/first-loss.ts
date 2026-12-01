import type { Migration } from "migration-preflight";
import { createNodeSqliteMigrationDatabase } from "@migration-preflight/sqlite";
import { MigrationChain } from "migration-preflight";

import { SEEDS_BY_TAG } from "./seeds";

/**
 * Replays the history one more migration at a time, on a fresh database each time, and checks every
 * seed planted so far. Returns the tag of the first migration after which a seed is gone, or
 * `undefined` when every seed survives the whole history.
 */
export const firstLossyMigration = async (
  migrations: readonly Migration[],
): Promise<string | undefined> => {
  const planted = new Set<string>();

  for (const migration of new MigrationChain(
    createNodeSqliteMigrationDatabase(),
    migrations,
  ).ordered()) {
    const chain = new MigrationChain(createNodeSqliteMigrationDatabase(), migrations);
    await chain.applyThrough(migration.idx, (applied) => SEEDS_BY_TAG.get(applied.tag) ?? []);
    planted.add(migration.tag);

    const seeds = [...planted].flatMap((tag) => SEEDS_BY_TAG.get(tag) ?? []);
    for (const seed of seeds) {
      if (!(await chain.hasRow(seed.table, seed.id))) return migration.tag;
    }
  }
  return undefined;
};
