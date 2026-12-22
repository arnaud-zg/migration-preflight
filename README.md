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

<img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT">
<img src="https://img.shields.io/badge/Powered%20by-pnpm%20workspaces-F69220?logo=pnpm&logoColor=white" alt="Powered by pnpm workspaces">
<img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/ESM-Ready-green" alt="ESM Ready">
<img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22">

<table>
<tr><th>Library</th><th>Version</th><th>Downloads</th><th>Maturity</th></tr>
<tr>
<td><a href="./packages/migration-preflight/README.md"><code>migration-preflight</code></a></td>
<td><a href="https://www.npmjs.com/package/migration-preflight"><img src="https://img.shields.io/npm/v/migration-preflight.svg?label=npm" alt="migration-preflight npm version"></a></td>
<td><a href="https://npm-stat.com/charts.html?package=migration-preflight"><img src="https://img.shields.io/npm/dm/migration-preflight.svg?label=downloads" alt="migration-preflight npm downloads"></a></td>
<td rowspan="3"><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/.maturity-score/README.md"><img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/.maturity-score/migration-preflight.svg" alt="migration-preflight maturity"></a></td>
</tr>
<tr>
<td><a href="./packages/migration-preflight-sqlite/README.md"><code>@migration-preflight/sqlite</code></a></td>
<td><a href="https://www.npmjs.com/package/@migration-preflight/sqlite"><img src="https://img.shields.io/npm/v/@migration-preflight/sqlite.svg?label=npm" alt="@migration-preflight/sqlite npm version"></a></td>
<td><a href="https://npm-stat.com/charts.html?package=%40migration-preflight%2Fsqlite"><img src="https://img.shields.io/npm/dm/@migration-preflight/sqlite.svg?label=downloads" alt="@migration-preflight/sqlite npm downloads"></a></td>
</tr>
<tr>
<td><a href="./packages/migration-preflight-postgres/README.md"><code>@migration-preflight/postgres</code></a></td>
<td><a href="https://www.npmjs.com/package/@migration-preflight/postgres"><img src="https://img.shields.io/npm/v/@migration-preflight/postgres.svg?label=npm" alt="@migration-preflight/postgres npm version"></a></td>
<td><a href="https://npm-stat.com/charts.html?package=%40migration-preflight%2Fpostgres"><img src="https://img.shields.io/npm/dm/@migration-preflight/postgres.svg?label=downloads" alt="@migration-preflight/postgres npm downloads"></a></td>
</tr>
</table>

</div>

---

<p align="center">
  <img src="assets/how-it-works.png" width="440" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI. If every row is still right, it is safe to ship." />
</p>

## 🔴 What it catches: migrations that break on real data

A required column with no default applies to an empty table, then is blocked in production by the
users already there:

```sql
ALTER TABLE "users" ADD COLUMN "name" text NOT NULL;
```

This test has a user in place first. Each seed is planted right after the migration it is named
after:

```ts
// migrations.test.ts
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
[examples/required-column.integration.test.ts](./packages/migration-preflight-postgres/examples/required-column.integration.test.ts)
runs both versions.

The same test also catches:

| Break                                                                      | Caught by                               |
| -------------------------------------------------------------------------- | --------------------------------------- |
| Rows block the migration: a unique index, a type change, a new foreign key | the replay throws, naming the migration |
| A row is gone                                                              | checked after every migration           |
| A row has wrong values                                                     | `run.getRow`                            |
| A reference points nowhere                                                 | checked after the last migration        |

Each blocked case, with its fix:
[How-to](./docs/migration-preflight/how-to.md#fix-a-migration-blocked-by-existing-rows).

## ⚡ Quick start

```sh
pnpm add -D migration-preflight @migration-preflight/postgres
```

Save the [test above](#-what-it-catches-migrations-that-break-on-real-data) as `migrations.test.ts`,
with your own folder, tables and rows. `fromFolder` reads Drizzle, Prisma or plain SQL. On SQLite,
install `@migration-preflight/sqlite` and use `sqlite()` instead of `postgres()`.

Each seeded row is checked after every later migration. A failure names the migration at fault:

```
users#u1, seeded after 0000_create_users, is gone after 0003_rebuild_users
0004_add_users_email_unique failed on statement 1 of 1: could not create unique index "users_email_unique"
```

Copy a real one:
[a first test on SQLite](./packages/migration-preflight-sqlite/examples/migrations.integration.test.ts),
or
[a fuller history on Postgres](./packages/migration-preflight-postgres/examples/advanced.integration.test.ts),
with related tables, a backfill and a unique index.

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
