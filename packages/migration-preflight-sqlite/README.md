# 🪶 @migration-preflight/sqlite

<div align="center">

<img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT">
<img src="https://img.shields.io/badge/TypeScript-007ACC?logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/ESM-Ready-green" alt="ESM Ready">
<img src="https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white" alt="Node >=22">

<table>
<tr><th>Library</th><th>Version</th><th>Downloads</th><th>Maturity</th></tr>
<tr><td><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight/README.md"><code>migration-preflight</code></a></td><td><a href="https://www.npmjs.com/package/migration-preflight"><img src="https://img.shields.io/npm/v/migration-preflight.svg?label=npm" alt="migration-preflight npm version"></a></td><td><a href="https://npm-stat.com/charts.html?package=migration-preflight"><img src="https://img.shields.io/npm/dm/migration-preflight.svg?label=downloads" alt="migration-preflight npm downloads"></a></td><td rowspan="2"><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/.maturity-score/README.md"><img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/.maturity-score/migration-preflight.svg" alt="migration-preflight maturity"></a></td></tr>
<tr><td><a href="https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-sqlite/README.md"><code>@migration-preflight/sqlite</code></a></td><td><a href="https://www.npmjs.com/package/@migration-preflight/sqlite"><img src="https://img.shields.io/npm/v/@migration-preflight/sqlite.svg?label=npm" alt="@migration-preflight/sqlite npm version"></a></td><td><a href="https://npm-stat.com/charts.html?package=@migration-preflight/sqlite"><img src="https://img.shields.io/npm/dm/@migration-preflight/sqlite.svg?label=downloads" alt="@migration-preflight/sqlite npm downloads"></a></td></tr>
</table>

</div>

**Test SQLite migrations against real data, zero runtime dependencies.**

The SQLite driver for
[`migration-preflight`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight/README.md).
A migration that is blocked by existing rows, or corrupts them, usually only fails once it meets
real data, and by then it already ran. This package is what lets that test run against SQLite.

Zero runtime dependencies: `node:sqlite` is a Node builtin, so testing your SQLite migrations never
requires installing or configuring anything else.

<p align="center">
  <img src="https://raw.githubusercontent.com/arnaud-zg/migration-preflight/main/assets/how-it-works.png" width="440" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI. If every row is still right, it is safe to ship." />
</p>

## Install

```sh
pnpm add -D migration-preflight @migration-preflight/sqlite
```

## Two entry points

So a consumer of the raw driver never has to install `drizzle-orm` / `better-sqlite3`:

| Import                                | Use it for                                              |
| ------------------------------------- | ------------------------------------------------------- |
| `@migration-preflight/sqlite`         | Seed-between-migrations tests, the one that matters     |
| `@migration-preflight/sqlite/drizzle` | Quick "does the whole history apply cleanly" smoke test |

```ts
// Seed-between-migrations test
import { sqlite } from "@migration-preflight/sqlite";
// Quick smoke test
import { runDrizzleBetterSqliteMigrations } from "@migration-preflight/sqlite/drizzle";
```

## Usage

Works with any migration folder, Drizzle, Prisma or plain SQL:

```ts
import { sqlite } from "@migration-preflight/sqlite";
import { preflight } from "migration-preflight";
import { fromFolder } from "migration-preflight/sources";
import { expect, it } from "vitest";

it("existing users survive every migration", async () => {
  const run = await preflight({
    database: sqlite(),
    migrations: fromFolder("drizzle"), // Drizzle, Prisma or plain SQL, detected
    seeds: { "0000_create_users": { users: [{ id: "u1", email: "a@b.com" }] } },
  });

  expect(await run.getRow("users", "u1")).toMatchObject({ email: "a@b.com" });
});
```

No emulator, no device, no Docker, this runs in plain Node, as fast as any other test. See
[How-to § Pick a migration source](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md#read-prisma-or-plain-sql-migrations)
for what each folder layout looks like.

## 📦 Packages

| Package                                                                                                                                       | What it's for                 |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| [`migration-preflight`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight/README.md)                    | Core: replay engine, ports    |
| `@migration-preflight/sqlite`                                                                                                                 | SQLite driver (`node:sqlite`) |
| [`@migration-preflight/postgres`](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-postgres/README.md) | Postgres driver (PGlite)      |

_`@migration-preflight/sqlite` isn't linked above: that's this package._

## Contributing

```bash
pnpm --filter @migration-preflight/sqlite test        # run the test suite
pnpm --filter @migration-preflight/sqlite typecheck   # type-check
pnpm --filter @migration-preflight/sqlite lint        # eslint
```

## License

MIT

## 📚 Documentation

| If you want to…                  | Read                                                                                                                        |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| learn by doing, from scratch     | 🚀 [Tutorial](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/tutorial.md)              |
| get a specific task done         | 🛠️ [How-to guides](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/how-to.md)           |
| look up a command, field or rule | 📖 [Reference](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/reference.md)            |
| understand why it works this way | 💡 [Explanation](https://github.com/arnaud-zg/migration-preflight/blob/main/docs/migration-preflight/explanation.md)        |
| see what changed in each release | 📜 [Changelog](https://github.com/arnaud-zg/migration-preflight/blob/main/packages/migration-preflight-sqlite/CHANGELOG.md) |
