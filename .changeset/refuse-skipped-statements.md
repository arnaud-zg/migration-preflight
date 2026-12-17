---
"@migration-preflight/sqlite": patch
---

A migration with several statements and no `--> statement-breakpoint` between them is refused.
SQLite ran only the first and said nothing, so a `DELETE` further down never ran and the preflight
passed.
