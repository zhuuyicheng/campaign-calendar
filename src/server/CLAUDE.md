# server

A Fastify REST API under `/api` over PostgreSQL (`pg`). It stores campaigns and returns them; it holds no business rules of its own.

- `main.ts` starts it on `PORT` (default 3000; Vite proxies `/api` here). `db/schema.sql` at the repo root holds the §4 table; `npm run db:reset` recreates it with seed data.

## Invariants

- Validate every request body with the domain's Zod schema. Never re-implement a rule here.
- Responses use the contract shape: numbers stay numbers, times end `+08:00`, nulls stay null, no status (A10).
- Errors follow §4 and API-7: `error` always, `fields` for validation; a 500 never leaks a stack trace.
- The CHECK constraints in `schema.sql` mirror R2, R5, A2, A5 and A6 and must stay in step with the domain.
- Database access goes through `DATABASE_URL`, never a hard-coded connection string.
- Keep the pool's `error` listener in `database.ts`. Without it, a dropped idle connection kills the process (VERIFICATION #1).

## Tests

- `src/server/<concept>.int.test.ts`; each title starts with its SPEC ID (`API-5.1 …`).
- `npm run db:up`, then `npm run test:int`. They run against `campaigns_test`, which is created only on a fresh Docker volume (`docker compose down -v` to recreate it).

## SPEC sections

- §4: API-1 to API-7, error body, table
- §3: R2.6, R5.3, API-5.1, API-6.1, plus the end-to-end repeats of R2.3, R2.5, R3.1, R5.2
- §2: A4, A9, A10, A14
