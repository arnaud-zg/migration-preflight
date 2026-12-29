# @migration-preflight/sqlite

## 0.4.6

### Fixes

- [`9f46a2f`](https://github.com/arnaud-zg/migration-preflight/commit/9f46a2f0de56d1fe61e26e3b34fb8c4cadcd9af3) - Improve validation of auto-release configuration.
- Updated dependencies [[`9f46a2f`](https://github.com/arnaud-zg/migration-preflight/commit/9f46a2f0de56d1fe61e26e3b34fb8c4cadcd9af3)]:
  - migration-preflight@0.4.6

## 0.4.5

### Fixes

- The README shows how mature the package is, next to its version and downloads. (https://github.com/arnaud-zg/migration-preflight/pull/72)
- Updated dependencies [[`56da45e`](https://github.com/arnaud-zg/migration-preflight/commit/56da45e03bd9c35e0244e406ca668faf6a6ce8c8)]:
  - migration-preflight@0.4.5

## 0.4.4

### Fixes

- The adapters accept later patches of `migration-preflight`, not only the exact version they shipped with. (https://github.com/arnaud-zg/migration-preflight/pull/67)
- Updated dependencies []:
  - migration-preflight@0.4.4

## 0.4.3

### Fixes

- The README diagram is now a tall one you can read on a phone without zooming. (https://github.com/arnaud-zg/migration-preflight/pull/60)

- A migration with several statements and no `--> statement-breakpoint` between them is refused. SQLite ran only the first and said nothing, so a `DELETE` further down never ran and the preflight passed. (https://github.com/arnaud-zg/migration-preflight/pull/64)

- Ship with shiplane 0.6.0-rc.16. (https://github.com/arnaud-zg/migration-preflight/pull/59)
- Updated dependencies [[`d54bbd3`](https://github.com/arnaud-zg/migration-preflight/commit/d54bbd3816e719785eb24a64abb67e92b35d46a2), [`9dc9245`](https://github.com/arnaud-zg/migration-preflight/commit/9dc92457c7edb19bba5e071c73147e07f9743bc4), [`f16aa15`](https://github.com/arnaud-zg/migration-preflight/commit/f16aa150d3c262dad27bce008df8ef50a846c85d), [`6305d84`](https://github.com/arnaud-zg/migration-preflight/commit/6305d845c2fb86c09cb5a92b1a4320bf2a1e73b5)]:
  - migration-preflight@0.4.3

## 0.4.2

### Patch Changes

- [#56](https://github.com/arnaud-zg/migration-preflight/pull/56) [`aafdaad`](https://github.com/arnaud-zg/migration-preflight/commit/aafdaadf945f671d385362d587fefd67444ff069) Thanks [@arnaud-zg](https://github.com/arnaud-zg)! - The README opens with the same badges and family table as every package, and ends with its
  documentation and changelog.
- Updated dependencies [[`aafdaad`](https://github.com/arnaud-zg/migration-preflight/commit/aafdaadf945f671d385362d587fefd67444ff069)]:
  - migration-preflight@0.4.2

## 0.4.1

### Patch Changes

- [#53](https://github.com/arnaud-zg/migration-preflight/pull/53) [`23fae0f`](https://github.com/arnaud-zg/migration-preflight/commit/23fae0f4a4a7b0f9d02a63f08901245093f54f00) Thanks [@arnaud-zg](https://github.com/arnaud-zg)! - Ship with shiplane 0.6.0-rc.6.
- Updated dependencies [[`c1fb13b`](https://github.com/arnaud-zg/migration-preflight/commit/c1fb13b409213a61ea688b04379c87d6ea05cb64), [`23fae0f`](https://github.com/arnaud-zg/migration-preflight/commit/23fae0f4a4a7b0f9d02a63f08901245093f54f00)]:
  - migration-preflight@0.4.1

## 0.4.0

### Minor Changes

- [#51](https://github.com/arnaud-zg/migration-preflight/pull/51) [`6fbc06f`](https://github.com/arnaud-zg/migration-preflight/commit/6fbc06fc7eb89114bcbf7b8187b3bcfea3cdddb6) Thanks [@arnaud-zg](https://github.com/arnaud-zg)! - **Breaking:** each adapter has one name. Replace `createNodeSqliteMigrationDatabase` with `sqlite`
  and `createPgliteMigrationDatabase` with `postgres`; they take the same arguments.
  
  Test your migrations with one call:
  `preflight({ database: sqlite(), migrations: fromFolder("drizzle"), seeds })` replays the history,
  inserts your seed rows as plain objects, and checks each one survives every later migration. A
  failure names the migration at fault: the statement the database refused, the migration that deleted
  a row, a typo in a seed tag, or a broken foreign key. `fromFolder` detects Drizzle, Prisma or plain
  SQL folders, and `MigrationChain` errors now name the failing migration and statement too.

### Patch Changes

- Updated dependencies [[`6fbc06f`](https://github.com/arnaud-zg/migration-preflight/commit/6fbc06fc7eb89114bcbf7b8187b3bcfea3cdddb6)]:
  - migration-preflight@0.4.0

## 0.3.5

### Patch Changes

- [#49](https://github.com/arnaud-zg/migration-preflight/pull/49) [`169fdf8`](https://github.com/arnaud-zg/migration-preflight/commit/169fdf8e876f83cc495f2442426cf16a8372264a) Thanks [@arnaud-zg](https://github.com/arnaud-zg)! - The three packages now share one version: install matching numbers, such as
  `migration-preflight@0.3.5` with `@migration-preflight/sqlite@0.3.5`.
- Updated dependencies [[`169fdf8`](https://github.com/arnaud-zg/migration-preflight/commit/169fdf8e876f83cc495f2442426cf16a8372264a)]:
  - migration-preflight@0.3.5

## 0.3.4

### Patch Changes

- [#45](https://github.com/arnaud-zg/migration-preflight/pull/45) [`164e086`](https://github.com/arnaud-zg/migration-preflight/commit/164e08658f9d922afed3319014f4dfade65023b3) Thanks [@arnaud-zg](https://github.com/arnaud-zg)! - The README opens on what it catches when your tests run, before production: a migration blocked by
  existing rows, or one that leaves them corrupted. npm search finds it under `data-integrity`.

- [#44](https://github.com/arnaud-zg/migration-preflight/pull/44) [`d95a9f7`](https://github.com/arnaud-zg/migration-preflight/commit/d95a9f71d4a5abbd859743d89d14e01ced4cff86) Thanks [@arnaud-zg](https://github.com/arnaud-zg)! - The README shows how a preflight works in one picture: seed rows, run the next migration, check the
  rows, for every migration.
- Updated dependencies [[`d95a9f7`](https://github.com/arnaud-zg/migration-preflight/commit/d95a9f71d4a5abbd859743d89d14e01ced4cff86), [`70c301a`](https://github.com/arnaud-zg/migration-preflight/commit/70c301a838e77e7aea305123c8b78d237fcf2ce0), [`164e086`](https://github.com/arnaud-zg/migration-preflight/commit/164e08658f9d922afed3319014f4dfade65023b3), [`0ac065f`](https://github.com/arnaud-zg/migration-preflight/commit/0ac065fa8cc8f643e97c2e87c7eedd4b7074f135)]:
  - migration-preflight@0.2.4

## 0.3.3

### Patch Changes

- [#42](https://github.com/arnaud-zg/migration-preflight/pull/42) [`a501bb1`](https://github.com/arnaud-zg/migration-preflight/commit/a501bb1472e3efdd83fe449cb9d834ce1f541d63) Thanks [@arnaud-zg](https://github.com/arnaud-zg)! - Releases go through shiplane 0.6.0-nightly.21, and each shipped pull request gets a release comment.
- Updated dependencies [[`a501bb1`](https://github.com/arnaud-zg/migration-preflight/commit/a501bb1472e3efdd83fe449cb9d834ce1f541d63)]:
  - migration-preflight@0.2.3

## 0.3.2

### Patch Changes

- [#39](https://github.com/arnaud-zg/migration-preflight/pull/39) [`1eb7ede`](https://github.com/arnaud-zg/migration-preflight/commit/1eb7ede9f80574902aadf0ed2bcdfcbf8ae13ec6) - The README links point to the new docs pages, its first example has every import it needs, and the
  npm keywords are trimmed to the seven that people search for.

- [#31](https://github.com/arnaud-zg/migration-preflight/pull/31) [`a707162`](https://github.com/arnaud-zg/migration-preflight/commit/a7071629b79a67492b18f22fb350de5e6dd06212) - Smaller install: the published build is minified, with source maps and the same exports.

- [#36](https://github.com/arnaud-zg/migration-preflight/pull/36) [`2e8f51a`](https://github.com/arnaud-zg/migration-preflight/commit/2e8f51a8d7ee3ee8395e713c8fe8f8b50700069c) - Accepts any drizzle-orm `0.45.x` from `0.45.2`, and any better-sqlite3 `12.x` from `12.5.0`, instead
  of one exact version: no peer warning on the current patch releases.
- Updated dependencies [[`1eb7ede`](https://github.com/arnaud-zg/migration-preflight/commit/1eb7ede9f80574902aadf0ed2bcdfcbf8ae13ec6), [`a707162`](https://github.com/arnaud-zg/migration-preflight/commit/a7071629b79a67492b18f22fb350de5e6dd06212), [`afd13b9`](https://github.com/arnaud-zg/migration-preflight/commit/afd13b9a4cc0b78091ed89a87d9111288c9bbe68)]:
  - migration-preflight@0.2.2

## 0.3.1

### Patch Changes

- Updated dependencies [[`d15ed97`](https://github.com/arnaud-zg/migration-preflight/commit/d15ed9733c5834d93bcbd2984501237a545fcdc4)]:
  - migration-preflight@0.2.1

## 0.3.0

### Minor Changes

- [#27](https://github.com/arnaud-zg/migration-preflight/pull/27) [`dce258c`](https://github.com/arnaud-zg/migration-preflight/commit/dce258c88c10678d16a2babccaa16daa566299a3) Thanks [@arnaud-zg](https://github.com/arnaud-zg)! - Rename `@migration-preflight/adapters-sqlite` to `@migration-preflight/sqlite` and
  `@migration-preflight/adapters-postgres` to `@migration-preflight/postgres`. Same API and same
  `./drizzle` subpath: replace the package name in your install command and imports. The old names were
  removed from npm.

> Formerly published as `@migration-preflight/adapters-sqlite`. Entries up to 0.2.0 were released under that name.

## 0.2.0

### Minor Changes

- ✨ Test any migration history the same way, end to end.
  
  - `prismaFileSource` and `sqlFileSource` join `drizzleFileSource`: read a Prisma `prisma/migrations/`
    directory or a flat folder of numbered `.sql` files, no custom reader required.
  - `applyAll()` replays your whole migration history in one call, no `migrations.at(-1)!.idx` math,
    and it's a safe no-op on an empty history.

### Patch Changes

- Updated dependencies []:
  - migration-preflight@0.2.0

## 0.1.0

### Patch Changes

- First release. Test database migrations against real data before they ship, not after.
  
  A migration can pass every check on an empty local database and still silently drop rows or break
  foreign keys the moment it runs against a database that has real data. This release lets you seed a
  row, replay your migrations through it, and assert the row and its relations survive. No Docker, no
  test database to stand up.
  
  Packages:
  
  - `migration-preflight`: core replay engine, no runtime dependencies
  - `@migration-preflight/adapters-sqlite`: SQLite support (`node:sqlite`)
  - `@migration-preflight/adapters-postgres`: Postgres support (PGlite, in-memory)
- Updated dependencies []:
  - migration-preflight@0.1.1
