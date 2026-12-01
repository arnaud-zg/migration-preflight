# 🚀 migration-preflight

<p align="center">
  <img src="assets/icon.png" width="128" height="128" alt="migration-preflight logo" />
</p>

<div align="center">
  <b>Find data loss and corruption at build time, not at runtime: a test checks your data between every migration.</b>
  <br/><br/>
  <a href="https://www.npmjs.com/package/migration-preflight"><img src="https://img.shields.io/npm/v/migration-preflight.svg" alt="npm version"></a>
  <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22"></a>
</div>

<p align="center">
  <img src="assets/how-it-works.svg" width="800" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still there, and repeat for every migration. A missing row is caught at the migration that lost it." />
</p>

## 🔴 What it catches: silent data loss in a migration

This migration applies cleanly, with no error and no warning:

```sql
DROP TABLE users;
--> statement-breakpoint
CREATE TABLE users (id text PRIMARY KEY, email text NOT NULL, bio text);
```

On an empty database it passes, because there is nothing to lose. With one row seeded before it, the
same test fails in CI, before the migration ever reaches production:

```
 FAIL  preflight.test.ts > keeps an existing user through every later migration
AssertionError: expected false to be true // Object.is equality
```

A row that survives with wrong values is caught the same way: `getRow` returns the whole row, so the
test compares every column.

The [Tutorial](./docs/migration-preflight/tutorial.md#5-break-the-second-migration) reproduces this
in 10 minutes.

## ⚡ Quick start

```sh
pnpm add -D migration-preflight @migration-preflight/sqlite
```

```ts
import { join } from "node:path";
import type { SqlStatement } from "migration-preflight";
import { createNodeSqliteMigrationDatabase } from "@migration-preflight/sqlite"; // or -postgres
import { MigrationChain, renderInsert } from "migration-preflight";
import { drizzleFileSource } from "migration-preflight/sources"; // or prismaFileSource, sqlFileSource

const migrations = drizzleFileSource(join(import.meta.dirname, "out"));
const chain = new MigrationChain(createNodeSqliteMigrationDatabase(), migrations);

// Seed a row after the first migration, then check it survives every later one.
const seedsByTag = new Map<string, readonly SqlStatement[]>([
  [
    "0000_create_users", // match your own first migration's tag
    [{ sql: renderInsert("users", { id: "u1", email: "a@b.com" }), params: [] }],
  ],
]);

await chain.applyAll((migration) => seedsByTag.get(migration.tag) ?? []);

await chain.hasRow("users", "u1"); // true, the row survived the whole history
```

The [Tutorial](./docs/migration-preflight/tutorial.md) walks through it step by step. To name the
exact migration that lost a row, see
[How-to § Find the migration that lost a row](./docs/migration-preflight/how-to.md#find-the-migration-that-lost-a-row).

| Package                                                                              | What it's for                 |
| ------------------------------------------------------------------------------------ | ----------------------------- |
| [`migration-preflight`](./packages/migration-preflight/README.md)                    | Core: replay engine, ports    |
| [`@migration-preflight/sqlite`](./packages/migration-preflight-sqlite/README.md)     | SQLite driver (`node:sqlite`) |
| [`@migration-preflight/postgres`](./packages/migration-preflight-postgres/README.md) | Postgres driver (PGlite)      |

## 🧭 Is it for you?

- **Use it if** you write TypeScript and run Drizzle, Prisma or plain SQL migrations on SQLite or
  Postgres. Tests run in Vitest or Jest, with no Docker.
- **Pick something else if** you need MySQL, rollback tests, or your exact production Postgres
  version: see
  [Explanation § Compared to other tools](./docs/migration-preflight/explanation.md#compared-to-other-tools).

## 📚 Documentation

[🚀 Tutorial](./docs/migration-preflight/tutorial.md) ·
[🛠️ How-to](./docs/migration-preflight/how-to.md) ·
[📖 Reference](./docs/migration-preflight/reference.md) ·
[💡 Explanation](./docs/migration-preflight/explanation.md) · [📚 All docs](./docs/README.md)

[Contributing](./CONTRIBUTING.md) · MIT
