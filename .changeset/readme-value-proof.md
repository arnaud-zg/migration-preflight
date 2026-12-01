---
"migration-preflight": patch
"@migration-preflight/sqlite": patch
"@migration-preflight/postgres": patch
---

The README opens on what it catches when your tests run, before production: a migration blocked by
existing rows, or one that leaves them corrupted. npm search finds it under `data-integrity`.
