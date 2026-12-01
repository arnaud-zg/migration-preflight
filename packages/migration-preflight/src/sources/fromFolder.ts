import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import type { Migration } from "../migrationChain.ports";
import { drizzleFileSource } from "./drizzleFileSource";
import { prismaFileSource } from "./prismaFileSource";
import { sqlFileSource } from "./sqlFileSource";

const isPrismaFolder = (dir: string): boolean =>
  readdirSync(dir, { withFileTypes: true }).some(
    (entry) => entry.isDirectory() && existsSync(join(dir, entry.name, "migration.sql")),
  );

const hasSqlFiles = (dir: string): boolean =>
  readdirSync(dir).some((file) => file.endsWith(".sql"));

/**
 * Reads a migrations folder whatever wrote it: a Drizzle `out/` folder (`meta/_journal.json`),
 * Prisma migrations (`<name>/migration.sql`, or the `prisma/` folder above them) or a flat folder of `.sql` files. A relative path
 * resolves from the working directory, the package root when a test runner starts.
 */
export const fromFolder = (dir: string): readonly Migration[] => {
  if (!existsSync(dir)) throw new Error(`migrations folder not found: ${dir}`);
  if (existsSync(join(dir, "meta", "_journal.json"))) return drizzleFileSource(dir);
  if (isPrismaFolder(dir)) return prismaFileSource(dir);
  const prismaMigrations = join(dir, "migrations");
  if (existsSync(prismaMigrations) && isPrismaFolder(prismaMigrations)) {
    return prismaFileSource(prismaMigrations);
  }
  if (hasSqlFiles(dir)) return sqlFileSource(dir);
  throw new Error(
    `no migrations found in ${dir}: expected a Drizzle folder (meta/_journal.json),` +
      ` Prisma migrations (<name>/migration.sql) or .sql files`,
  );
};
