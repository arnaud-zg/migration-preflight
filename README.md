# 🚀 migration-preflight

<p align="center">
  <img src="assets/icon.png" width="128" height="128" alt="migration-preflight logo" />
</p>

<div align="center">
  <b>Find migrations that break on real data when your tests run, not in production.</b>
  <br/>
  Every migration runs with rows in place: Drizzle, Prisma or plain SQL, on SQLite or Postgres, no Docker.
</div>

---

<div align="center">

<!-- Badges -->

<a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
<a href="https://pnpm.io/"><img src="https://img.shields.io/badge/Powered%20by-pnpm%20workspaces-F69220?logo=pnpm&logoColor=white" alt="Powered by pnpm workspaces"></a>
<img src="https://img.shields.io/badge/ESM-Ready-green" alt="ESM Ready">
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript"></a>
<a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22"></a>
<img src="https://img.shields.io/badge/core-zero%20deps-brightgreen" alt="Zero runtime deps in the core">
<br/>
<a href="https://www.npmjs.com/package/migration-preflight"><img src="https://img.shields.io/npm/v/migration-preflight.svg?label=migration-preflight" alt="migration-preflight npm version"></a>
<a href="https://www.npmjs.com/package/@migration-preflight/sqlite"><img src="https://img.shields.io/npm/v/@migration-preflight/sqlite.svg?label=sqlite" alt="sqlite npm version"></a>
<a href="https://www.npmjs.com/package/@migration-preflight/postgres"><img src="https://img.shields.io/npm/v/@migration-preflight/postgres.svg?label=postgres" alt="postgres npm version"></a>
<br/>
<a href="https://npm-stat.com/charts.html?package=migration-preflight"><img src="https://img.shields.io/npm/dm/migration-preflight.svg?label=migration-preflight" alt="migration-preflight npm downloads"></a>
<a href="https://npm-stat.com/charts.html?package=%40migration-preflight%2Fsqlite"><img src="https://img.shields.io/npm/dm/@migration-preflight/sqlite.svg?label=sqlite" alt="sqlite npm downloads"></a>
<a href="https://npm-stat.com/charts.html?package=%40migration-preflight%2Fpostgres"><img src="https://img.shields.io/npm/dm/@migration-preflight/postgres.svg?label=postgres" alt="postgres npm downloads"></a>

</div>

---

<p align="center">
  <img src="assets/how-it-works.svg" width="800" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI." />
</p>

## 🔴 What it catches: migrations that break on real data

A required column with no default applies to an empty table, then is blocked in production by the
users already there:

```sql
ALTER TABLE "users" ADD COLUMN "name" text NOT NULL;
```

Seed one user before it, and your test fails first, locally or in CI:

```
error: column "name" of relation "users" contains null values
```

The fix is to move the data first: add the column nullable, backfill it from real data, then make it
required.
[examples/required-column.ts](./packages/migration-preflight-postgres/examples/required-column.ts)
tests both versions.

```sql
ALTER TABLE "users" ADD COLUMN "name" text;
--> statement-breakpoint
UPDATE "users" SET "name" = "profiles"."display_name"
  FROM "profiles" WHERE "profiles"."user_id" = "users"."id";
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL;
```

The same test also catches:

| Break                                                                      | Caught by                |
| -------------------------------------------------------------------------- | ------------------------ |
| Rows block the migration: a unique index, a type change, a new foreign key | the replay throws        |
| A row is gone                                                              | `hasRow`                 |
| A row has wrong values                                                     | `getRow`                 |
| A reference points nowhere                                                 | `foreignKeyViolations()` |

Each blocked case, with its fix:
[How-to](./docs/migration-preflight/how-to.md#fix-a-migration-blocked-by-existing-rows).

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

Step by step: [Tutorial](./docs/migration-preflight/tutorial.md), 10 minutes.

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
