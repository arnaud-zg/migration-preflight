# 🚀 migration-preflight

<p align="center">
  <img src="assets/icon.png" width="128" height="128" alt="migration-preflight logo" />
</p>

<div align="center">
  <b>Test your database migrations before you ship them, not after they've already run on real data.</b>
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

## ✨ What is migration-preflight?

migration-preflight is a database-agnostic testing library that helps you:

- 🌱 **Seed rows between any two migrations**, then prove they survive every later one, unchanged
- 🔴 **Catch silent data loss** before it ships, not after it already ran on real data
- 🔌 **Test any migration tool**: Drizzle, Prisma, or plain SQL files, no custom reader needed
- 🐘🪶 **Run against real Postgres or SQLite**, no Docker, no external server
- 🧩 **Zero config**: point it at your migrations folder and replay

> No mocks, no fixtures to maintain. Just your real migration history, replayed against real data.

## 🐛 The problem

A migration can drop and recreate a table, or rename a column by dropping the old one. It applies
cleanly, no error, and still destroys every row that was in it. An empty local database never
catches that: there's nothing in it to lose.

## 🌱 The idea

Plant rows between migrations, run the next one, and check the rows survived. That's the difference
between "it didn't crash" and "my data is safe."

<p align="center">
  <img src="assets/how-it-works.svg" width="800" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still there, and repeat for every migration. A missing row is caught at the migration that lost it." />
</p>

Seed after any migration you like, and check after the whole replay, or after each step to name the
exact migration that lost a row:
[How-to § Find the migration that lost a row](./docs/migration-preflight/how-to.md#find-the-migration-that-lost-a-row).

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

See the [Tutorial](./docs/migration-preflight/tutorial.md) to walk through this step by step, or
[How-to § Seed a row between migrations](./docs/migration-preflight/how-to.md#seed-many-rows-and-check-each-one)
for the full recipe. Seeding more rows is another `seedsByTag` entry, not a rewritten callback.

## 📦 Packages

| Package                                                                              | What it's for                 |
| ------------------------------------------------------------------------------------ | ----------------------------- |
| [`migration-preflight`](./packages/migration-preflight/README.md)                    | Core: replay engine, ports    |
| [`@migration-preflight/sqlite`](./packages/migration-preflight-sqlite/README.md)     | SQLite driver (`node:sqlite`) |
| [`@migration-preflight/postgres`](./packages/migration-preflight-postgres/README.md) | Postgres driver (PGlite)      |

No database driver or ORM dependency in the core. Add only the adapter you actually test against.
Ships with Drizzle, Prisma, and plain-SQL-file sources; anything else plugs in through a custom
`MigrationSource`, see
[How-to § Add a custom `MigrationSource`](./docs/migration-preflight/how-to.md#read-another-migration-format).

## 📚 Documentation

- 🚀 **[Tutorial](./docs/migration-preflight/tutorial.md)**: seed a row, run a migration, prove it
  survives.
- 🛠️ **[How-to guides](./docs/migration-preflight/how-to.md)**: task recipes.
- 📖 **[Reference](./docs/migration-preflight/reference.md)**: every export and signature.
- 💡 **[Explanation](./docs/migration-preflight/explanation.md)**: design rationale.

Every page, and which package you need: [📚 Docs](./docs/README.md).

## 🤝 Contributing

```sh
pnpm install
pnpm verify
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) to report an issue or open a pull request, and
[How-to § Release a new version](./docs/contributing/how-to.md#release-a-new-version) to ship one.

## License

MIT
