# Campaign Calendar

A small website for merchant cashback campaigns. Shoppers browse and search campaigns on a calendar; staff create, edit and delete them in a CMS.

- `docs/BRIEF.md` is the source of truth.
- `docs/SPEC.md` holds the requirement IDs, assumptions and test cases. Read the section you need, not the whole file.
- `docs/CHECKLIST.md` holds the manual checks for what's only visible on screen.

## Modules

- **domain**: every business rule (cashback format, upsize, status, Singapore time, validation, search, calendar order) as pure functions, shared by the server and the web app. Located in `src/domain`.
- **server**: a REST API over PostgreSQL that validates every request with the domain schema. Located in `src/server`.
- **web**: React pages: the shopper calendar at `/` and the staff CMS at `/cms`. Located in `src/web`.

Each module has its own CLAUDE.md with its design and rules. Read it before changing that module.

## Commands (run in the repo root)

- `npm run db:up`: start PostgreSQL in Docker (host port 5433)
- `npm run db:reset`: recreate the tables and load the seed data
- `npm run dev`: start the API and the web app together
- `npm run check`: typecheck and unit tests (fast, no database). It must pass before you finish.
- `npm run test:int`: API tests against the test database (run `npm run db:up` first)
- `npm test`: every test

## Rules for every module

- Build only what SPEC.md asks for: no extra features, states, limits or dependencies. If something seems missing, ask first.
- Business rules live only in `src/domain`. The server and the web app call them; they never re-implement them.
- All times are Singapore time (UTC+8). Nothing may depend on the computer's timezone: the tests run with it set to America/New_York to prove that.
- Every requirement ID in SPEC.md (R1, CAL-1, CMS-1, API-1, …) has a test with that ID in its name. A requirement that can only be seen on screen gets a step in `docs/CHECKLIST.md` instead.
- Never weaken, skip or delete a test to make it pass. If you think a test is wrong, explain why and stop.
- TypeScript strict mode, no `any`. Validate everything that comes from outside with the domain's Zod schema.
- Name files after the concept they hold (`cashback.ts`, `status.ts`). No `utils.ts` or `helpers.ts`.
- Stay inside the module the task is about. If another module needs to change, say so first.
- When a decision in SPEC.md changes, update SPEC.md in the same change.
- Never run `git commit` or `git push`. When a phase or a fix is done and the checks are green, stop and suggest a commit message; for a fix, say what caught the problem (a test ID, the Stop hook, a reviewer or a manual check). I commit and push myself.
