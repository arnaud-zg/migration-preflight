import type { Migration } from "./migrationChain.ports";

const MAX_SQL_SHOWN = 200;

const firstLines = (sql: string): string => {
  const flat = sql.replace(/\s+/g, " ").trim();
  return flat.length > MAX_SQL_SHOWN ? `${flat.slice(0, MAX_SQL_SHOWN)}…` : flat;
};

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/**
 * A migration statement the database refused. Names the migration and the statement, so a history
 * of forty migrations points straight at the one to fix. The driver's error stays as `cause`.
 */
export class MigrationFailedError extends Error {
  override readonly name = "MigrationFailedError";

  constructor(
    readonly migration: Migration,
    readonly statement: number,
    readonly statements: number,
    readonly sql: string,
    cause: unknown,
    context = "",
  ) {
    super(
      `${migration.tag} failed on statement ${statement} of ${statements}: ${messageOf(cause)}\n` +
        `  ${firstLines(sql)}${context}`,
      { cause },
    );
  }
}

/** A seed that was lost, could not be planted, or does not match the history. */
export class PreflightError extends Error {
  override readonly name = "PreflightError";

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

export { messageOf };
