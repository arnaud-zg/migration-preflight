# 🚀 migration-preflight

<div align="center">

<img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT">
<img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/ESM-Ready-green" alt="ESM Ready">
<img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22">

<table>
<tr><th>Library</th><th>Version</th><th>Downloads</th><th>Maturity</th></tr>
<tr><td><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight/README.md"><code>migration-preflight</code></a></td><td><a href="https://www.npmjs.com/package/migration-preflight"><img src="https://img.shields.io/npm/v/migration-preflight.svg?label=npm" alt="migration-preflight npm version"></a></td><td><a href="https://npm-stat.com/charts.html?package=migration-preflight"><img src="https://img.shields.io/npm/dm/migration-preflight.svg?label=downloads" alt="migration-preflight npm downloads"></a></td><td rowspan="3"><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/.maturity-score/README.md"><img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/.maturity-score/migration-preflight.svg" alt="migration-preflight maturity"></a></td></tr>
<tr><td><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-sqlite/README.md"><code>@migration-preflight/sqlite</code></a></td><td><a href="https://www.npmjs.com/package/@migration-preflight/sqlite"><img src="https://img.shields.io/npm/v/@migration-preflight/sqlite.svg?label=npm" alt="@migration-preflight/sqlite npm version"></a></td><td><a href="https://npm-stat.com/charts.html?package=@migration-preflight/sqlite"><img src="https://img.shields.io/npm/dm/@migration-preflight/sqlite.svg?label=downloads" alt="@migration-preflight/sqlite npm downloads"></a></td></tr>
<tr><td><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/README.md"><code>@migration-preflight/postgres</code></a></td><td><a href="https://www.npmjs.com/package/@migration-preflight/postgres"><img src="https://img.shields.io/npm/v/@migration-preflight/postgres.svg?label=npm" alt="@migration-preflight/postgres npm version"></a></td><td><a href="https://npm-stat.com/charts.html?package=@migration-preflight/postgres"><img src="https://img.shields.io/npm/dm/@migration-preflight/postgres.svg?label=downloads" alt="@migration-preflight/postgres npm downloads"></a></td></tr>
</table>

</div>

**Find migrations that break on real data when your tests run, not in production: every migration
runs with data in place.**

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/how-it-works.png" width="440" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI. If every row is still right, it is safe to ship." />
</p>

## What it catches: migrations that break on real data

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
[examples/required-column.integration.test.ts](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/examples/required-column.integration.test.ts)
runs both versions.

The same test also catches:

| Break                                                                      | Caught by                |
| -------------------------------------------------------------------------- | ------------------------ |
| Rows block the migration: a unique index, a type change, a new foreign key | the replay throws        |
| A row is gone                                                              | `hasRow`                 |
| A row has wrong values                                                     | `getRow`                 |
| A reference points nowhere                                                 | `foreignKeyViolations()` |

Each blocked case, with its fix:
[How-to](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md#fix-a-migration-blocked-by-existing-rows).

## Is it for you?

- **Use it if** you write TypeScript and run Drizzle, Prisma or plain SQL migrations on SQLite or
  Postgres. Tests run in Vitest or Jest, with no Docker.
- **Pick something else if** you need MySQL, rollback tests, or your exact production Postgres
  version: see
  [Explanation § Compared to other tools](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/explanation.md#compared-to-other-tools).

## Quick start

```sh
pnpm add -D migration-preflight @migration-preflight/postgres
```

Save the [test above](#what-it-catches-migrations-that-break-on-real-data) as `migrations.test.ts`,
with your own folder, tables and rows. `fromFolder` reads Drizzle, Prisma or plain SQL. On SQLite,
install `@migration-preflight/sqlite` and use `sqlite()` instead of `postgres()`.

Each seeded row is checked after every later migration, and a failure names the migration at fault.
Copy a real one:
[a first test on SQLite](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-sqlite/examples/migrations.integration.test.ts)
or
[a fuller history on Postgres](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/examples/advanced.integration.test.ts).

Step by step:
[Tutorial](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/tutorial.md),
10 minutes.

## 📦 Packages

This package is the dialect-agnostic core: the replay engine and the ports it runs against. No
database driver, no ORM dependency.

| Package                                                                                                                                       | What it's for                 |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `migration-preflight`                                                                                                                         | Core: replay engine, ports    |
| [`@migration-preflight/sqlite`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-sqlite/README.md)     | SQLite driver (`node:sqlite`) |
| [`@migration-preflight/postgres`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/README.md) | Postgres driver (PGlite)      |

_`migration-preflight` isn't linked above: that's this package._

## Contributing

[Contributing](https://github.com/arnaud-zg/migration-preflight/blob/main/CONTRIBUTING.md)

## License

MIT

## 📚 Documentation

| If you want to…                  | Read                                                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| learn by doing, from scratch     | 🚀 [Tutorial](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/tutorial.md)       |
| get a specific task done         | 🛠️ [How-to guides](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md)    |
| look up a command, field or rule | 📖 [Reference](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/reference.md)     |
| understand why it works this way | 💡 [Explanation](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/explanation.md) |
| see what changed in each release | 📜 [Changelog](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight/CHANGELOG.md) |
