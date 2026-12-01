---
"migration-preflight": minor
"@migration-preflight/sqlite": minor
"@migration-preflight/postgres": minor
---

Test your migrations with one call:
`preflight({ database: sqlite(), migrations: fromFolder("drizzle"), seeds })` replays the history,
inserts your seed rows as plain objects, and checks each one survives every later migration. A
failure names the migration at fault: the statement the database refused, the migration that deleted
a row, a typo in a seed tag, or a broken foreign key. `fromFolder` detects Drizzle, Prisma or plain
SQL folders, and `MigrationChain` errors now name the failing migration and statement too.
**Breaking:** the adapters are renamed, with one name each. Replace
`createNodeSqliteMigrationDatabase` with `sqlite` and `createPgliteMigrationDatabase` with
`postgres`; they take the same arguments.
