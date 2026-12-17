---
"migration-preflight": patch
---

A seeded row is no longer reported as gone when the database writes its key in another form: an
uppercase `uuid`, a `numeric(10, 2)`, a `char(n)` or a timestamp on Postgres.
