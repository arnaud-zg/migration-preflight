# 🚀 migration-preflight

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/icon.png" width="128" height="128" alt="migration-preflight logo" />
</p>

<div align="center">
  <b>Find data loss and corruption at build time, not at runtime: a test checks your data between every migration.</b>
</div>

---

<div align="center">

<!-- Badges -->

<a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT"></a>
<a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript"></a>
<a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22"></a>
<img src="https://img.shields.io/badge/core-zero%20deps-brightgreen" alt="Zero runtime deps"> <br/>
<a href="https://www.npmjs.com/package/migration-preflight"><img src="https://img.shields.io/npm/v/migration-preflight.svg" alt="npm version"></a>
<a href="https://npm-stat.com/charts.html?package=migration-preflight"><img src="https://img.shields.io/npm/dm/migration-preflight.svg" alt="npm downloads"></a>

</div>

---

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/how-it-works.png" width="800" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still there, and repeat for every migration. A missing row is caught at the migration that lost it." />
</p>

## What it catches: silent data loss in a migration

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

To name the exact migration that lost a row, check after each step:
[How-to § Find the migration that lost a row](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md#find-the-migration-that-lost-a-row).

## Is it for you?

- **Use it if** you write TypeScript and run Drizzle, Prisma or plain SQL migrations on SQLite or
  Postgres. Tests run in Vitest or Jest, with no Docker.
- **Pick something else if** you need MySQL, rollback tests, or your exact production Postgres
  version: see
  [Explanation § Compared to other tools](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/explanation.md#compared-to-other-tools).

## Quick start

```sh
pnpm add -D migration-preflight @migration-preflight/sqlite
```

```ts
import { join } from "node:path";
import { createNodeSqliteMigrationDatabase } from "@migration-preflight/sqlite"; // or -postgres
import { MigrationChain } from "migration-preflight";
import { drizzleFileSource } from "migration-preflight/sources"; // or prismaFileSource, sqlFileSource

const migrations = drizzleFileSource(join(import.meta.dirname, "out"));
const chain = new MigrationChain(createNodeSqliteMigrationDatabase(), migrations);

await chain.applyAll();
```

The payoff, catching a migration that silently drops data, comes from seeding a row between two
migrations. See [Seeding between migrations](#seeding-between-migrations) below.

## 📦 Packages

This package is the dialect-agnostic core: the replay engine and the ports it runs against. No
database driver, no ORM dependency.

| Package                                                                                                                                       | What it's for                 |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `migration-preflight`                                                                                                                         | Core: replay engine, ports    |
| [`@migration-preflight/sqlite`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-sqlite/README.md)     | SQLite driver (`node:sqlite`) |
| [`@migration-preflight/postgres`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/README.md) | Postgres driver (PGlite)      |

_`migration-preflight` isn't linked above: that's this package._

## Seeding between migrations

A seed is a row tagged with the migration it goes in right after, a test fixture only, never
imported by production code. `applyAll` runs it in place after that migration, so you can assert the
row is still correct once every later migration has run:

```ts
import type { SqlStatement } from "migration-preflight";
import { renderInsert } from "migration-preflight";

const seedsByTag = new Map<string, readonly SqlStatement[]>([
  [
    "0000_create_users", // match your own first migration's tag
    [{ sql: renderInsert("users", { id: "u1", email: "a@b.com" }), params: [] }],
  ],
]);

await chain.applyAll((migration) => seedsByTag.get(migration.tag) ?? []);

// Still there after every later migration ran? Then this migration history is safe.
expect(await chain.hasRow("users", "u1")).toBe(true);
expect(await chain.foreignKeyViolations()).toEqual([]);
```

Seeding more rows is another `seedsByTag` entry, not a rewritten callback. See
[How-to § Seed a row between migrations](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md#seed-many-rows-and-check-each-one)
for the full recipe, including a primary key column other than `id`.

## Integrating with Drizzle, Prisma, plain SQL, and Postgres

`migration-preflight` itself only knows the `MigrationSource`, `MigrationDatabase`, and `SqlDialect`
ports. Concrete support comes from two other packages, plus three bundled sources:

- **`drizzleFileSource`**, **`prismaFileSource`**, **`sqlFileSource`** (all from
  `migration-preflight/sources`) each read a different migrations layout, Drizzle's journal,
  Prisma's `migrations/` folder, or a flat folder of `.sql` files, into the `Migration[]` this
  package replays.
- **`@migration-preflight/sqlite`** and **`@migration-preflight/postgres`** each supply a
  `MigrationDatabase` and, behind a `/drizzle` subpath, a thin wrapper over Drizzle's own migrator
  for a quick "does it apply cleanly" check.

## 📚 Documentation

- 🚀
  **[Tutorial](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/tutorial.md)**:
  seed a row, run a migration, prove it survives.
- 🛠️
  **[How-to guides](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md)**:
  task recipes.
- 📖
  **[Reference](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/reference.md)**:
  every export and signature.
- 💡
  **[Explanation](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/explanation.md)**:
  design rationale.

## Contributing

```bash
pnpm --filter migration-preflight test        # run the test suite
pnpm --filter migration-preflight typecheck   # type-check
pnpm --filter migration-preflight lint        # eslint
```

No database, no network, no setup, everything here runs in plain Node.

## License

MIT
