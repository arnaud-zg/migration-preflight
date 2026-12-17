import type { MigrationDatabase } from "migration-preflight";
import type { StatementSync } from "node:sqlite";
import { DatabaseSync } from "node:sqlite";

const BLANKS_AND_COMMENTS = /^(?:[\s;]|--.*|\/\*[\s\S]*?\*\/)+/;

/**
 * Prepares the only statement of `sql`. SQLite compiles the first and drops the rest without a word,
 * so a later `DELETE` would never run and the replay would pass: more than one is refused.
 */
const prepareOnly = (database: DatabaseSync, sql: string): StatementSync => {
  const first = sql.replace(BLANKS_AND_COMMENTS, "");
  const statement = database.prepare(first);
  const rest = first.slice(statement.sourceSQL.length).replace(BLANKS_AND_COMMENTS, "");
  if (rest === "") return statement;
  throw new Error(
    "SQLite runs one statement at a time, and would skip all but the first here." +
      ' Put "--> statement-breakpoint" between them',
  );
};

/**
 * A MigrationDatabase on an in-memory node:sqlite database, set up like an on-device SQLite driver
 * (expo-sqlite): foreign keys on, and double-quoted string literals allowed, which some generated
 * migrations rely on. Test-only, zero runtime dependencies.
 */
export const sqlite = (): MigrationDatabase => {
  const database = new DatabaseSync(":memory:", {
    enableForeignKeyConstraints: true,
    enableDoubleQuotedStringLiterals: true,
  });

  return {
    dialect: { placeholder: () => "?" },
    run: (sql, parameters = []) => {
      prepareOnly(database, sql).run(...parameters);
    },
    query: (sql, parameters = []) => database.prepare(sql).all(...parameters),
    transaction: async (work) => {
      database.exec("BEGIN");
      try {
        await work();
        database.exec("COMMIT");
      } catch (error) {
        database.exec("ROLLBACK");
        throw error;
      }
    },
    foreignKeyViolations: () => database.prepare("PRAGMA foreign_key_check").all(),
  };
};
