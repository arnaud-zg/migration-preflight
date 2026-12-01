---
"migration-preflight": patch
"@migration-preflight/sqlite": patch
"@migration-preflight/postgres": patch
---

The README opens on what it catches when your tests run, before production: a migration that fails
on existing rows, or loses them. npm search now finds it under `data-loss`.
