import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Migration } from "migration-preflight";
import { preflight } from "migration-preflight";
import { fromFolder } from "migration-preflight/sources";
import { describe, expect, it } from "vitest";

import { sqlite } from "../index";

const history = (...sqls: string[]): Migration[] =>
  sqls.map((sql, idx) => ({ idx, tag: `000${idx}_step`, sql }));

const createUsers = "CREATE TABLE users (id text PRIMARY KEY, email text)";
const oneUser = { "0000_step": { users: [{ id: "u1", email: "a@b.com" }] } };

describe("preflight on SQLite", () => {
  it("keeps checking a renamed table's rows, once it is back under its old name", async () => {
    const migrations = history(
      createUsers,
      "ALTER TABLE users RENAME TO people",
      "ALTER TABLE people RENAME TO users",
    );

    const run = await preflight({ database: sqlite(), migrations, seeds: oneUser });

    expect(await run.hasRow("users", "u1")).toBe(true);
  });

  it("reports the seeded rows of a table that is gone after the last migration", async () => {
    const migrations = history(createUsers, "DROP TABLE users");

    await expect(preflight({ database: sqlite(), migrations, seeds: oneUser })).rejects.toThrow(
      'table "users" can\'t be read after the last migration (no such table: users), so its seeded rows are lost: u1',
    );
  });

  it("names the migration that deleted a seeded row, even with foreign keys deferred", async () => {
    const migrations = history(
      createUsers,
      "CREATE TABLE posts (id integer PRIMARY KEY, author_id text REFERENCES users(id))",
      "PRAGMA defer_foreign_keys = ON\n--> statement-breakpoint\nDELETE FROM users",
    );
    const seeds = { ...oneUser, "0001_step": { posts: [{ id: 1, author_id: "u1" }] } };

    await expect(preflight({ database: sqlite(), migrations, seeds })).rejects.toThrow(
      /^users#u1, seeded after 0000_step, is gone after 0002_step$/,
    );
  });

  it("reports a reference a migration left pointing nowhere", async () => {
    const migrations = history(
      createUsers,
      "CREATE TABLE posts (id integer PRIMARY KEY, author_id text REFERENCES users(id))",
      "PRAGMA defer_foreign_keys = ON\n--> statement-breakpoint\nINSERT INTO posts VALUES (7, 'ghost')",
    );

    await expect(preflight({ database: sqlite(), migrations, seeds: oneUser })).rejects.toThrow(
      "foreign key violations after the last migration:\n  posts row 7 references a missing users row",
    );
  });

  it("finds rows by the key column named in keys", async () => {
    const migrations = history("CREATE TABLE profiles (user_id text PRIMARY KEY, bio text)");
    const seeds = { "0000_step": { profiles: [{ user_id: "u1", bio: "hi" }] } };

    const run = await preflight({
      database: sqlite(),
      migrations,
      seeds,
      keys: { profiles: "user_id" },
    });

    expect(await run.getRow("profiles", "u1")).toEqual({ user_id: "u1", bio: "hi" });
  });

  it("refuses a seed row with no key, before running any migration", async () => {
    const seeds = { "0000_step": { users: [{ email: "a@b.com" }] } };

    await expect(
      preflight({ database: sqlite(), migrations: history(createUsers), seeds }),
    ).rejects.toThrow('seed users row 1 after 0000_step has no "id" to find it by');
  });

  it("lists the tags when a seed tag is nothing like any of them", async () => {
    const seeds = { "9999_unrelated_change": oneUser["0000_step"] };

    await expect(
      preflight({ database: sqlite(), migrations: history(createUsers), seeds }),
    ).rejects.toThrow('seed tag "9999_unrelated_change" matches no migration. Tags: 0000_step');
  });

  it("suggests the tag a typo meant", async () => {
    const migrations = [
      { idx: 0, tag: "0000_create_users", sql: createUsers },
      { idx: 1, tag: "0001_add_posts", sql: "CREATE TABLE posts (id text)" },
    ];
    const seeds = { "0001_ad_post": { posts: [{ id: "p1" }] } };

    await expect(preflight({ database: sqlite(), migrations, seeds })).rejects.toThrow(
      'seed tag "0001_ad_post" matches no migration. Did you mean "0001_add_posts"?',
    );
  });

  it("says which rows were in place when a migration is refused", async () => {
    const migrations = history(
      createUsers,
      "CREATE TABLE posts (id text)",
      "ALTER TABLE users ADD COLUMN name text NOT NULL",
    );
    const seeds = {
      "0000_step": { users: [{ id: "u1" }, { id: "u2" }] },
      "0001_step": { posts: [{ id: "p1" }] },
    };

    await expect(preflight({ database: sqlite(), migrations, seeds })).rejects.toThrow(
      "\n  seeded rows in place: users (2), posts (1)",
    );
  });

  it("finds the one row lost among more than a query can ask for", async () => {
    const users = Array.from({ length: 1001 }, (_, index) => ({ id: `u${index}` }));
    const migrations = history(createUsers, "DELETE FROM users WHERE id = 'u1000'");

    await expect(
      preflight({ database: sqlite(), migrations, seeds: { "0000_step": { users } } }),
    ).rejects.toThrow("users#u1000, seeded after 0000_step, is gone after 0001_step");
  });

  it("lets the default apply to a column seeded as undefined", async () => {
    const migrations = history("CREATE TABLE users (id text, role text DEFAULT 'member')");
    const seeds = { "0000_step": { users: [{ id: "u1", role: undefined }] } };

    const run = await preflight({ database: sqlite(), migrations, seeds });

    expect(await run.query("SELECT role FROM users WHERE id = ?", ["u1"])).toEqual([
      { role: "member" },
    ]);
    expect(await run.hasRow("users", "u2")).toBe(false);
  });

  it("names the seed the database refused", async () => {
    const seeds = { "0000_step": { users: [{ id: "u1", nickname: "ada" }] } };

    await expect(
      preflight({ database: sqlite(), migrations: history(createUsers), seeds }),
    ).rejects.toThrow(
      "seed users#u1 could not be inserted after 0000_step: table users has no column named nickname",
    );
  });
});

describe("a migration with several statements and no breakpoint on SQLite", () => {
  it("is refused, naming it, rather than passing with a DELETE that never ran", async () => {
    const migrations = history(createUsers, "CREATE TABLE posts (id text);\nDELETE FROM users;");

    await expect(preflight({ database: sqlite(), migrations, seeds: oneUser })).rejects.toThrow(
      "0001_step failed on statement 1 of 1: SQLite runs one statement at a time, and would skip all but the first here.",
    );
  });

  it("runs every statement of a Prisma file split at each line end, as the how-to shows", async () => {
    const migrations = history(
      createUsers,
      '-- CreateTable\nCREATE TABLE "posts" (\n  "id" TEXT\n);\n\n-- Clean\nDELETE FROM "users";\n',
    ).map((migration) => ({
      ...migration,
      sql: migration.sql.replaceAll(/;$/gm, ";\n--> statement-breakpoint"),
    }));

    await expect(preflight({ database: sqlite(), migrations, seeds: oneUser })).rejects.toThrow(
      "users#u1, seeded after 0000_step, is gone after 0001_step",
    );
  });

  it.each([
    ["a trailing semicolon and newline", `${createUsers};\n`],
    ["comments after it", `${createUsers}; -- done\n/* all\nof it */\n`],
    ["comments before it", `-- CreateTable\n/* users; all */\n${createUsers};`],
    ["a semicolon in a string", `${createUsers.slice(0, -1)} DEFAULT 'a; b')`],
    ["a trigger, whose body has semicolons", "TRIGGER"],
  ])("still runs one statement with %s", async (_, sql) => {
    const trigger =
      "CREATE TRIGGER keep AFTER INSERT ON users BEGIN UPDATE users SET email = 'x'; UPDATE users SET email = 'y'; END;";
    const migrations = sql === "TRIGGER" ? history(createUsers, trigger) : history(sql);

    const run = await preflight({
      database: sqlite(),
      migrations,
      seeds: { [migrations.at(-1)?.tag ?? ""]: oneUser["0000_step"] },
    });

    expect(await run.hasRow("users", "u1")).toBe(true);
  });
});

describe("fromFolder", () => {
  const examples = join(import.meta.dirname, "..", "..", "examples");
  const tagsIn = (folder: string) => fromFolder(join(examples, folder)).map(({ tag }) => tag);

  it("reads Drizzle, Prisma and plain SQL folders without being told which", () => {
    expect(tagsIn("drizzle")).toEqual(["0000_create_users", "0001_add_users_bio"]);
    expect(tagsIn("prisma")).toEqual([
      "20240101000000_create_users",
      "20240102000000_add_users_bio",
    ]);
    expect(tagsIn("sql")).toEqual(["0000_create_users", "0001_add_users_bio"]);
  });

  it("says what it looked for in a folder with no migrations", () => {
    const empty = mkdtempSync(join(tmpdir(), "preflight-"));
    mkdirSync(join(empty, "notes"));
    writeFileSync(join(empty, "README.md"), "");

    expect(() => fromFolder(empty)).toThrow(`no migrations found in ${empty}`);
  });

  it("says when the folder does not exist", () => {
    expect(() => fromFolder("does-not-exist")).toThrow(
      "migrations folder not found: does-not-exist",
    );
  });
});
