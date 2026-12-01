import type {
  Migration,
  MigrationDatabase,
  SqlRow,
  SqlStatement,
  SqlValue,
} from "./migrationChain.ports";
import { applyMigration, quoteIdentifier } from "./migrationChain";
import { messageOf, PreflightError } from "./preflightErrors";

/** One row to insert: column name to value. A column left `undefined` takes its default. */
export type SeedRow = Readonly<Record<string, SqlValue | undefined>>;

/** Rows to insert after one migration, by table: `{ users: [{ id: "u1", email: "a@b.com" }] }`. */
export type SeedTables = Readonly<Record<string, readonly SeedRow[]>>;

/** Rows to insert, keyed by the tag of the migration they follow. */
export type Seeds = Readonly<Record<string, SeedTables>>;

export interface PreflightOptions {
  /** Where the history is replayed: `sqlite()` or `postgres()` from an adapter package. */
  readonly database: MigrationDatabase;
  /** The history, in order: `fromFolder("drizzle")` from `migration-preflight/sources`. */
  readonly migrations: readonly Migration[];
  /** Rows to insert after the migration whose tag keys them. Each must survive the rest. */
  readonly seeds?: Seeds;
  /** The key column of a table whose key is not `id`: `{ profiles: "user_id" }`. */
  readonly keys?: Readonly<Record<string, string>>;
}

/** The database after a successful replay, for checks of your own. */
export interface PreflightRun {
  /** The row whose key (the `keys` column, else `id`) equals `key`, or undefined. */
  getRow(table: string, key: SqlValue): Promise<SqlRow | undefined>;
  /** Whether that row exists. */
  hasRow(table: string, key: SqlValue): Promise<boolean>;
  /** Runs any query, with `?` placeholders on SQLite and `$1`, `$2` on Postgres. */
  query(sql: string, params?: readonly SqlValue[]): Promise<SqlRow[]>;
}

/** A seeded row the replay follows: which table, which key, after which migration. */
type Planted = {
  readonly table: string;
  readonly keyColumn: string;
  readonly key: SqlValue;
  readonly tag: string;
};

const DEFAULT_KEY = "id";
const CHECKPOINT = "migration_preflight_check";

/** Edit distance, to suggest the tag a typo meant. */
const distance = (a: string, b: string): number => {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (const [i, charA] of [...a].entries()) {
    const current = [i + 1];
    for (const [j, charB] of [...b].entries()) {
      current.push(
        Math.min(
          (previous[j + 1] ?? 0) + 1,
          (current[j] ?? 0) + 1,
          (previous[j] ?? 0) + (charA === charB ? 0 : 1),
        ),
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
};

const closest = (tag: string, tags: readonly string[]): string | undefined => {
  const [best] = [...tags].sort((a, b) => distance(tag, a) - distance(tag, b));
  return best !== undefined && distance(tag, best) <= Math.max(3, tag.length / 3)
    ? best
    : undefined;
};

const label = (row: Planted): string => `${row.table}#${String(row.key)}`;

const keyColumnOf = (keys: PreflightOptions["keys"], table: string): string =>
  keys?.[table] ?? DEFAULT_KEY;

/** Checks every seed tag names a migration and every row carries its key, before running anything. */
const plan = (
  migrations: readonly Migration[],
  seeds: Seeds,
  keys: PreflightOptions["keys"],
): void => {
  const tags = migrations.map((migration) => migration.tag);
  for (const [tag, tables] of Object.entries(seeds)) {
    if (!tags.includes(tag)) {
      const suggestion = closest(tag, tags);
      throw new PreflightError(
        `seed tag "${tag}" matches no migration.` +
          (suggestion === undefined
            ? ` Tags: ${tags.join(", ")}`
            : ` Did you mean "${suggestion}"?`),
      );
    }
    for (const [table, rows] of Object.entries(tables)) {
      const keyColumn = keyColumnOf(keys, table);
      for (const [index, row] of rows.entries()) {
        if (row[keyColumn] === undefined || row[keyColumn] === null) {
          throw new PreflightError(
            `seed ${table} row ${index + 1} after ${tag} has no "${keyColumn}" to find it by.` +
              ` Set it, or name the key column: keys: { ${table}: "<column>" }`,
          );
        }
      }
    }
  }
};

const insertOf = (database: MigrationDatabase, table: string, row: SeedRow): SqlStatement => {
  const entries = Object.entries(row).filter(
    (entry): entry is [string, SqlValue] => entry[1] !== undefined,
  );
  const columns = entries.map(([column]) => quoteIdentifier(column)).join(", ");
  const values = entries.map((_, index) => database.dialect.placeholder(index)).join(", ");
  return {
    sql: `INSERT INTO ${quoteIdentifier(table)} (${columns}) VALUES (${values})`,
    params: entries.map(([, value]) => value),
  };
};

const selectOf = (database: MigrationDatabase, row: Planted): SqlStatement => ({
  sql:
    `SELECT * FROM ${quoteIdentifier(row.table)}` +
    ` WHERE ${quoteIdentifier(row.keyColumn)} = ${database.dialect.placeholder(0)}`,
  params: [row.key],
});

type Reading = { readonly found: boolean } | { readonly unreadable: string };

/**
 * Looks a seeded row up inside the replay's transaction. A table that is gone or renamed makes the
 * query fail; a savepoint keeps that failure from aborting the transaction on Postgres.
 */
const read = async (database: MigrationDatabase, row: Planted): Promise<Reading> => {
  const { sql, params } = selectOf(database, row);
  await database.run(`SAVEPOINT ${CHECKPOINT}`);
  try {
    const rows = await database.query(sql, params);
    await database.run(`RELEASE SAVEPOINT ${CHECKPOINT}`);
    return { found: rows.length > 0 };
  } catch (error) {
    await database.run(`ROLLBACK TO SAVEPOINT ${CHECKPOINT}`);
    await database.run(`RELEASE SAVEPOINT ${CHECKPOINT}`);
    return { unreadable: messageOf(error) };
  }
};

const inPlace = (planted: readonly Planted[]): string => {
  if (planted.length === 0) return "";
  const counts = new Map<string, number>();
  for (const row of planted) counts.set(row.table, (counts.get(row.table) ?? 0) + 1);
  const tables = [...counts].map(([table, count]) => `${table} (${count})`).join(", ");
  return `\n  seeded rows in place: ${tables}`;
};

const plant = async (
  database: MigrationDatabase,
  migration: Migration,
  tables: SeedTables,
  keys: PreflightOptions["keys"],
): Promise<Planted[]> => {
  const planted: Planted[] = [];
  for (const [table, rows] of Object.entries(tables)) {
    const keyColumn = keyColumnOf(keys, table);
    for (const row of rows) {
      const seeded: Planted = { table, keyColumn, key: row[keyColumn] ?? null, tag: migration.tag };
      const { sql, params } = insertOf(database, table, row);
      try {
        await database.run(sql, params);
      } catch (error) {
        throw new PreflightError(
          `seed ${label(seeded)} could not be inserted after ${migration.tag}: ${messageOf(error)}`,
          { cause: error },
        );
      }
      planted.push(seeded);
    }
  }
  return planted;
};

/** After a migration: a row whose table still reads must still be there. */
const checkAfter = async (
  database: MigrationDatabase,
  migration: Migration,
  planted: readonly Planted[],
): Promise<void> => {
  for (const row of planted) {
    const reading = await read(database, row);
    if ("found" in reading && !reading.found) {
      throw new PreflightError(
        `${label(row)}, seeded after ${row.tag}, is gone after ${migration.tag}`,
      );
    }
  }
};

/** SQLite's `PRAGMA foreign_key_check` row as a sentence; any other shape as JSON. */
const describeViolation = (violation: SqlRow): string => {
  const { table, rowid, parent } = violation;
  return typeof table === "string" && typeof parent === "string"
    ? `${table} row ${String(rowid)} references a missing ${parent} row`
    : JSON.stringify(violation);
};

/** After the last migration: every row must read, so a dropped table counts as lost. */
const checkAtEnd = async (
  database: MigrationDatabase,
  planted: readonly Planted[],
): Promise<void> => {
  const unreadable = new Map<string, { reason: string; rows: Planted[] }>();
  for (const row of planted) {
    const reading = await read(database, row);
    if ("unreadable" in reading) {
      const entry = unreadable.get(row.table) ?? { reason: reading.unreadable, rows: [] };
      entry.rows.push(row);
      unreadable.set(row.table, entry);
    }
  }
  const [first] = unreadable;
  if (first !== undefined) {
    const [table, { reason, rows }] = first;
    throw new PreflightError(
      `table "${table}" can't be read after the last migration (${reason}),` +
        ` so its seeded rows are lost: ${rows.map((row) => String(row.key)).join(", ")}.` +
        ` If it was renamed, seed the new name after the rename instead.`,
    );
  }
  const violations = await database.foreignKeyViolations();
  if (violations.length > 0) {
    const lines = violations.map((violation) => `  ${describeViolation(violation)}`).join("\n");
    throw new PreflightError(`foreign key violations after the last migration:\n${lines}`);
  }
};

/**
 * Replays every migration on `database`, inserts each seed after the migration whose tag keys it,
 * and checks each seeded row survives every later migration. Throws a readable error naming the
 * migration at fault when a migration is refused, a seed is lost, or a reference points nowhere.
 * Resolves with the database for checks of your own.
 */
export const preflight = async ({
  database,
  migrations,
  seeds = {},
  keys,
}: PreflightOptions): Promise<PreflightRun> => {
  plan(migrations, seeds, keys);

  await database.transaction(async () => {
    const planted: Planted[] = [];
    for (const migration of migrations) {
      await applyMigration(database, migration, inPlace(planted));
      await checkAfter(database, migration, planted);
      planted.push(...(await plant(database, migration, seeds[migration.tag] ?? {}, keys)));
    }
    await checkAtEnd(database, planted);
  });

  const getRow = async (table: string, key: SqlValue): Promise<SqlRow | undefined> => {
    const row: Planted = { table, keyColumn: keyColumnOf(keys, table), key, tag: "" };
    const { sql, params } = selectOf(database, row);
    return (await database.query(sql, params))[0];
  };

  return {
    getRow,
    hasRow: async (table, key) => (await getRow(table, key)) !== undefined,
    query: async (sql, params = []) => database.query(sql, params),
  };
};
