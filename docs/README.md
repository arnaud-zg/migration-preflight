[🏠 Home](../README.md) · **📚 Docs**

# 📚 Documentation

**Find migrations that break on real data when your tests run, not in production.**

A migration that works on an empty database can be blocked by real rows, or leave them corrupted.
migration-preflight replays your history against SQLite or Postgres with rows seeded in between, so
the break fails a test, locally or in CI. The four pages follow [Diátaxis](https://diataxis.fr/).

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="../assets/how-it-works-phone.png" />
    <img src="../assets/how-it-works.svg" width="720" alt="How migration-preflight works: seed rows, run the next migration, check the rows are still right, and repeat for every migration. A migration blocked by the rows, or one that corrupts them, is caught in CI. If every row is still right, it is safe to ship." />
  </picture>
</p>

| You want to...                          | Open                                                   |
| --------------------------------------- | ------------------------------------------------------ |
| Get it working for the first time       | 🚀 [Tutorial](./migration-preflight/tutorial.md)       |
| Solve one specific task                 | 🛠️ [How-to](./migration-preflight/how-to.md)           |
| Look up a function, type or export      | 📖 [Reference](./migration-preflight/reference.md)     |
| Understand why it works the way it does | 💡 [Explanation](./migration-preflight/explanation.md) |

## 🤔 Which packages do I need?

| You test against | Install                                                 | Runtime dependencies                                     |
| ---------------- | ------------------------------------------------------- | -------------------------------------------------------- |
| SQLite           | `migration-preflight` + `@migration-preflight/sqlite`   | none: `node:sqlite` is built in                          |
| Postgres         | `migration-preflight` + `@migration-preflight/postgres` | [PGlite](https://pglite.dev), an in-memory WASM Postgres |

The core reads Drizzle, Prisma and plain SQL migration folders on its own. Every example the pages
link lives in
[`packages/migration-preflight-sqlite/examples/`](../packages/migration-preflight-sqlite/examples/preflight.ts)
or
[`packages/migration-preflight-postgres/examples/`](../packages/migration-preflight-postgres/examples/extensions.ts),
and each package's `src/examples.integration.test.ts` runs them on every `pnpm test`.

## 🤝 Contributing to this repo

[How-to](./contributing/how-to.md) (run the checks, release, publish from GitHub Actions, deprecate
a package) · [Reference](./contributing/reference.md) (layout, scripts, changeset, findability and
link rules) · [Explanation](./contributing/explanation.md) (three packages, versioning policy,
tooling choices)
