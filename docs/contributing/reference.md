[🏠 Home](../../README.md) · [📚 Docs](../README.md) · Contributing: [🛠️ How-to](./how-to.md) · **📖
Reference** · [💡 Explanation](./explanation.md)

# 📖 Reference

Where everything lives, and the rules every pull request follows. Why they exist:
[Explanation](./explanation.md).

## Layout

```
packages/
  migration-preflight/              core: replay engine and ports, zero runtime dependencies
    src/index.ts                    MigrationChain, its ports, renderInsert, splitIntoStatements
    src/sources.ts                  the "./sources" entry: Drizzle, Prisma and SQL file sources
  migration-preflight-sqlite/       @migration-preflight/sqlite
    src/index.ts                    the node:sqlite MigrationDatabase
    src/drizzle.ts                  the "./drizzle" entry: drizzle's better-sqlite3 migrator
    examples/                       migrations and code the docs link
  migration-preflight-postgres/     @migration-preflight/postgres
    src/index.ts                    the PGlite MigrationDatabase
    src/drizzle.ts                  the "./drizzle" entry: drizzle's PGlite migrator
    examples/                       code the docs link
docs/                               this documentation
.github/workflows/ship.yml          releases through shiplane
```

Each package's `src/examples.integration.test.ts` runs its `examples/`; start with
[examples/preflight.ts](../../packages/migration-preflight-sqlite/examples/preflight.ts). Each
package's `dist/` (built by `tsdown`, gitignored) is what its `package.json` `exports` resolve to.

## Scripts

| Script (from repo root)        | Runs                                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| `pnpm lint`                    | `eslint .`                                                                                   |
| `pnpm lint:md`                 | `remark . --frail --quiet`                                                                   |
| `pnpm format` / `format:check` | `prettier --write .` / `prettier --check .`                                                  |
| `pnpm typecheck`               | `tsc -p tsconfig.typecheck.json` in every package                                            |
| `pnpm test`                    | `vitest run` in every package                                                                |
| `pnpm test:mutate`             | Stryker mutation testing in every package, fails under 70% killed; slow, run by hand         |
| `pnpm build`                   | `tsdown` in every package                                                                    |
| `pnpm verify`                  | typecheck, lint, lint:md, format:check, test, build                                          |
| `pnpm maturity-score`          | plays a round of [the maturity score](#the-maturity-score)                                   |
| `pnpm maturity-score:pr`       | plays a round and opens a pull request of `.maturity-score/` alone                           |
| `pnpm changeset`               | records a pending version bump, see [Changeset rules](#changeset-rules)                      |
| `pnpm release`                 | `shiplane`, which builds each package first, see [How-to](./how-to.md#release-a-new-version) |
| `pnpm shiplane status`         | what each package would release next                                                         |

Source: the root `package.json`.

## Changeset rules

| The pull request changes                                                    | Changeset                                      |
| --------------------------------------------------------------------------- | ---------------------------------------------- |
| a package's `src`: a fix, perf or refactor                                  | `--patch`                                      |
| a package's `src`: a feature, or a breaking change below 1.0.0              | `--minor`                                      |
| a package `README.md`, or `description` or `keywords` in its `package.json` | `--patch`: npm only shows them after a release |
| docs under `docs/`, examples, tooling, CI                                   | none                                           |

```sh
pnpm changeset --patch migration-preflight -m "What now works."
```

The public API is `src/index.ts`, `src/sources.ts` and `src/drizzle.ts`: a breaking change there
needs a `--minor` that says so. Any changeset bumps all three packages to the same version, see
[Explanation](./explanation.md#versioning-policy).

## The maturity score

[`.maturity-score/`](../../.maturity-score/README.md) says how far to trust the three packages,
scored as one family, and the one thing to do next. The levels are shared by every library of the
maintainer:
[`library.json`](https://github.com/arnaud-zg/configs/blob/main/maturity-score/library.json) in
`@arnaud-zg/configs`, and
[when each quest is met](https://github.com/arnaud-zg/configs/blob/main/docs/reference.md#maturity-game-for-libraries).

To refresh the badge in the READMEs, run this on an up to date `main` with nothing uncommitted:

```sh
GH_TOKEN=$(gh auth token) pnpm maturity-score:pr
```

"No open serious bug" reads issues labelled `bug`, `priority: high` and `pkg: migration-preflight`.
This repository has no `priority: high` label, so that quest always passes here.

## Findability rules

For each published package. Why: see
[Explanation](./explanation.md#the-packages-are-written-to-be-found).

| Where                      | Rule                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `description`              | One plain sentence, under 160 characters: what it does and the database or tool it works with                                                                                                                                                                                                                                                        |
| `keywords`                 | 3 to 7 tags with a big community (`database`, `migration`, `testing`, `drizzle`...)                                                                                                                                                                                                                                                                  |
| `homepage`, `repository`   | The package's README on GitHub, and `directory: packages/<folder>`                                                                                                                                                                                                                                                                                   |
| README, header             | `# <emoji> <name>`, then one centred block: the License, TypeScript, ESM and Node badges, then a Library / Version / Downloads / Maturity table. The main package lists its whole family, a plugin the main package and itself; a family shares one maturity badge. The root README adds the pnpm workspaces badge. No other picture, no stats chart |
| README, lead               | Root README: two lines in the centred block, the promise in bold, then one plain line of proof. Package README: one bold sentence under the header, the promise, a colon, the proof                                                                                                                                                                  |
| README, top                | The problem in the reader's words, then one picture of the result                                                                                                                                                                                                                                                                                    |
| README, first code example | Complete, `import` lines included                                                                                                                                                                                                                                                                                                                    |
| README, end                | `## 📚 Documentation` is the last section: an "If you want to… / Read" table linking the docs, then `📜 Changelog`                                                                                                                                                                                                                                   |
| Root README                | One line per package, linking to its README. Details stay in the package README                                                                                                                                                                                                                                                                      |

## Link rules

A reader goes from one page to the next without landing on a folder listing.

| Link                     | Rule                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| To a doc or a package    | A specific `.md` file, never its folder                                                              |
| Package README to docs   | One link per page: 🚀 Tutorial, 🛠️ How-to, 📖 Reference, 💡 Explanation                              |
| In a package README      | An absolute `https://github.com/arnaud-zg/migration-preflight/blob/main/...` URL, so it works on npm |
| Top of every `docs` page | The nav bar: 🏠 Home, 📚 Docs, then every sibling page                                               |
| To an example            | The file to read first, not the `examples/` folder                                                   |
