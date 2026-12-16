[🏠 Home](../../README.md) · [📚 Docs](../README.md) · `migration-preflight`: **🚀 Tutorial** ·
[🛠️ How-to](./how-to.md) · [📖 Reference](./reference.md) · [💡 Explanation](./explanation.md)

# 🚀 Tutorial

**Catch a migration that breaks on existing users, then fix it.**

New here? Do this once, in order: 5 steps, about 10 minutes.

You will:

1. write a test that has users in place while a two-migration Drizzle history runs on Postgres;
2. see it fail, because the second migration is blocked by a user;
3. rewrite that migration and see the same test pass.

## Before you start

- Node 22 or later: `node --version`.
- An empty folder with a `package.json` that has `"type": "module"`.

Postgres runs inside the test, so there is no server or Docker to set up.

## 1. Install the packages

```sh
npm install --save-dev migration-preflight @migration-preflight/postgres vitest
```

## 2. Add the migrations

Copy the `examples/drizzle-required-column` folder, which starts with
[0000_create_users.sql](../../packages/migration-preflight-postgres/examples/drizzle-required-column/0000_create_users.sql),
into your folder as `drizzle/`. It has the layout `drizzle-kit generate` writes:

```
drizzle/
├── meta/_journal.json
├── 0000_create_users.sql  CREATE TABLE "users" ("id" text PRIMARY KEY NOT NULL, "email" text NOT NULL);
└── 0001_add_name.sql      ALTER TABLE "users" ADD COLUMN "name" text NOT NULL;
```

## 3. Write the test

Save this as `migrations.test.ts`:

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

`preflight` runs every migration in order and plants each seed right after the migration it is named
after. `getRow` then reads each user back.

## 4. Run it

```sh
npx vitest run
```

It fails, and names the migration to fix:

```
0001_add_name failed on statement 1 of 1: column "name" of relation "users" contains null values
```

Ada was there before the column, so she has no name. On an empty database this migration passes.

## 5. Rewrite the migration

Replace the content of `drizzle/0001_add_name.sql` with three steps: add the column as optional,
fill it from the email, then make it required.

```sql
ALTER TABLE "users" ADD COLUMN "name" text;
--> statement-breakpoint
-- ada@b.com becomes ada
UPDATE "users" SET "name" = split_part("email", '@', 1);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL;
```

Run `npx vitest run` again. You should see:

```
 Test Files  1 passed (1)
      Tests  1 passed (1)
```

Ada is named `ada`, and Bob keeps `Bob`. This repo's tests run both versions, in
[examples/required-column.integration.test.ts](../../packages/migration-preflight-postgres/examples/required-column.integration.test.ts).

## Next

- Read a Prisma or plain SQL folder instead:
  [How-to](./how-to.md#read-prisma-or-plain-sql-migrations).
- Test on SQLite: start from
  [examples/migrations.integration.test.ts](../../packages/migration-preflight-sqlite/examples/migrations.integration.test.ts),
  which also catches a migration that loses a row.
- Seed many rows: [How-to](./how-to.md#seed-many-rows).
- Fix the other migrations that existing rows block:
  [How-to](./how-to.md#fix-a-migration-blocked-by-existing-rows).
- Test a fuller history, with related tables and a backfill:
  [How-to](./how-to.md#test-a-fuller-history).
