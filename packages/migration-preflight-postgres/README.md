# 🐘 @migration-preflight/postgres

<div align="center">

<img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT">
<img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/ESM-Ready-green" alt="ESM Ready">
<img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22">

<table>
<tr><th>Library</th><th>Version</th><th>Downloads</th><th>Maturity</th></tr>
<tr><td><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight/README.md"><code>migration-preflight</code></a></td><td><a href="https://www.npmjs.com/package/migration-preflight"><img src="https://img.shields.io/npm/v/migration-preflight.svg?label=npm" alt="migration-preflight npm version"></a></td><td><a href="https://npm-stat.com/charts.html?package=migration-preflight"><img src="https://img.shields.io/npm/dm/migration-preflight.svg?label=downloads" alt="migration-preflight npm downloads"></a></td><td rowspan="2"><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/.maturity-score/README.md"><img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/.maturity-score/migration-preflight.svg" alt="migration-preflight maturity"></a></td></tr>
<tr><td><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/README.md"><code>@migration-preflight/postgres</code></a></td><td><a href="https://www.npmjs.com/package/@migration-preflight/postgres"><img src="https://img.shields.io/npm/v/@migration-preflight/postgres.svg?label=npm" alt="@migration-preflight/postgres npm version"></a></td><td><a href="https://npm-stat.com/charts.html?package=@migration-preflight/postgres"><img src="https://img.shields.io/npm/dm/@migration-preflight/postgres.svg?label=downloads" alt="@migration-preflight/postgres npm downloads"></a></td></tr>
</table>

</div>

**Test Postgres migrations against real data, no Docker, no external server.**

The Postgres driver for
[`migration-preflight`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight/README.md).
A migration that silently drops or corrupts data usually only fails once it meets real data, and by
then it already ran. This package is what lets that test run against Postgres.

Backed by [PGlite](https://pglite.dev), an in-memory WASM Postgres. No Docker, no external server,
no network. It boots in milliseconds.

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/how-it-works.png" width="440" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI. If every row is still right, it is safe to ship." />
</p>

## Install

```sh
pnpm add -D migration-preflight @migration-preflight/postgres
```

## Two entry points

So a consumer of the raw driver never has to install `drizzle-orm`:

| Import                                  | Use it for                                              |
| --------------------------------------- | ------------------------------------------------------- |
| `@migration-preflight/postgres`         | Seed-between-migrations tests, the one that matters     |
| `@migration-preflight/postgres/drizzle` | Quick "does the whole history apply cleanly" smoke test |

```ts
// Seed-between-migrations test
import { postgres } from "@migration-preflight/postgres";
// Quick smoke test
import { runDrizzlePgliteMigrations } from "@migration-preflight/postgres/drizzle";
```

## Usage

A required column with no default applies to an empty table, then is blocked in production by the
users already there:

```sql
ALTER TABLE "users" ADD COLUMN "name" text NOT NULL;
```

This test has a user in place first. Each seed is planted right after the migration it is named
after:

```ts
import { postgres } from "@migration-preflight/postgres";
import { preflight } from "migration-preflight";
import { fromFolder } from "migration-preflight/sources";
import { expect, it } from "vitest";

it("every user has a name", async () => {
  const run = await preflight({
    database: postgres(),
    migrations: fromFolder("drizzle"),
    seeds: {
      // Ada signs up before the name exists
      "0000_create_users": { users: [{ id: "u1", email: "ada@b.com" }] },
      // Bob signs up after, with a name
      "0001_add_name": { users: [{ id: "u2", email: "bob@b.com", name: "Bob" }] },
    },
  });

  expect(await run.getRow("users", "u1")).toMatchObject({ name: "ada" });
  expect(await run.getRow("users", "u2")).toMatchObject({ name: "Bob" });
});
```

It fails, locally or in CI, before production does:

```
0001_add_name failed on statement 1 of 1: column "name" of relation "users" contains null values
```

Rewrite the migration: add the column as optional, fill it from the email, then make it required.

```sql
ALTER TABLE "users" ADD COLUMN "name" text;
--> statement-breakpoint
-- ada@b.com becomes ada
UPDATE "users" SET "name" = split_part("email", '@', 1);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL;
```

Run the test again and it passes: Ada is named `ada`, Bob keeps `Bob`.
[examples/required-column.integration.test.ts](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/examples/required-column.integration.test.ts)
runs both versions.

`fromFolder` works with any migration folder, Drizzle, Prisma or plain SQL. See
[How-to § Pick a migration source](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md#read-prisma-or-plain-sql-migrations)
for what each folder layout looks like.

## Foreign keys behave differently here than in SQLite

`foreignKeyViolations()` always returns `[]` on Postgres; a violation surfaces as a thrown error
from the `run`/`transaction` call that caused it instead. See
[Explanation](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/explanation.md#postgres-checks-foreign-keys-on-write)
for why, and
[How-to § Assert on foreign key integrity](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md#assert-foreign-key-integrity)
for how to test it.

## Postgres extensions (e.g. `pg_trgm`)

If a migration runs `CREATE EXTENSION ...`, PGlite needs that extension loaded up front, by building
the client yourself and passing it in. See
[How-to § Load Postgres extensions](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md#load-a-postgres-extension)
for the recipe.

## Known issue: high memory use in tests

Each PGlite instance is a full WASM-compiled Postgres, roughly 700MB+ peak RSS on its own. See
[Explanation](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/explanation.md#each-pglite-instance-costs-hundreds-of-megabytes)
for why, and how this package's own test suite works around it.

## 📦 Packages

| Package                                                                                                                                   | What it's for                 |
| ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| [`migration-preflight`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight/README.md)                | Core: replay engine, ports    |
| [`@migration-preflight/sqlite`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-sqlite/README.md) | SQLite driver (`node:sqlite`) |
| `@migration-preflight/postgres`                                                                                                           | Postgres driver (PGlite)      |

_`@migration-preflight/postgres` isn't linked above: that's this package._

## Contributing

```bash
pnpm --filter @migration-preflight/postgres test        # run the test suite
pnpm --filter @migration-preflight/postgres typecheck      # type-check
pnpm --filter @migration-preflight/postgres lint           # eslint
```

## License

MIT

## 📚 Documentation

| If you want to…                  | Read                                                                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| learn by doing, from scratch     | 🚀 [Tutorial](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/tutorial.md)                |
| get a specific task done         | 🛠️ [How-to guides](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md)             |
| look up a command, field or rule | 📖 [Reference](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/reference.md)              |
| understand why it works this way | 💡 [Explanation](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/explanation.md)          |
| see what changed in each release | 📜 [Changelog](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/CHANGELOG.md) |
