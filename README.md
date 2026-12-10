# Campaign Calendar

A small website for merchant cashback campaigns. Shoppers browse and search campaigns on a calendar at `/`,
grouped as Live, Upcoming and Ended. Staff create, edit and delete them in a CMS at `/cms`. All times are Singapore time (SGT, UTC+8).
Stack: TypeScript, React, Fastify and PostgreSQL. The business rules live in one shared domain module.

## Run it

Requires **Node 24** and **Docker**.

```sh
git clone https://github.com/zhuuyicheng/campaign-calendar.git && cd campaign-calendar
npm install
npm run db:up      # PostgreSQL in Docker, host port 5433
npm run db:reset   # tables and seed data (seed dates count from today)
npm run dev        # API and web app: http://localhost:5173 and http://localhost:5173/cms
```

To run the tests, use `npm test` for every test (needs `db:up`) or `npm run check` for the typecheck and unit tests, which need no database.

## Key assumptions

All of them, each with its reason, are in [docs/SPEC.md §2](docs/SPEC.md#2-assumptions). The main ones:

- The API takes ISO 8601 times with an explicit offset and always returns `+08:00`. Status is compared to the whole second (A4, A7).
- Values have at most 2 decimals and are above 0. An upsize checks the type first, then compares only the value (A1–A3).
- The browser loads every campaign and computes status, grouping, order and search with the shared domain code. There is no pagination (A10).
- Only the server validates, and the form shows the API's message beside each field. There is no login, and the last write wins (A13, A14).

## How it was verified

- **Automated:** 61 unit tests and 45 API tests against a test database. All of them run under `TZ=America/New_York`, so any use of the computer's timezone fails. Every requirement ID in SPEC.md is named in a test title or a checklist step.
- **Manual:** every on-screen-only check in [docs/CHECKLIST.md](docs/CHECKLIST.md) passed on 2026-12-10 against the seed data.
- **Reviews:** [docs/VERIFICATION.md](docs/VERIFICATION.md) records a spec audit and a correctness review, with a decision for every finding (fixed, known limitation or no action). It also records a mutation check: five rules were broken on purpose in the source, and each break made at least one test fail.

## How it was built

- [docs/SPEC.md](docs/SPEC.md) is the source of truth: requirement IDs, assumptions, test cases, the API and the build order. It is derived from [docs/BRIEF.md](docs/BRIEF.md).
- [CLAUDE.md](CLAUDE.md) holds the rules for the whole project, and each module has its own CLAUDE.md with its design: [src/domain](src/domain/CLAUDE.md), [src/server](src/server/CLAUDE.md) and [src/web](src/web/CLAUDE.md).
- `.claude/` holds the harness: a **Stop hook** that runs `npm run check` before the agent can finish, two read-only reviewer subagents (**spec-auditor** and **code-reviewer**), and a **/verify** skill that runs every check and maps the requirement IDs a change touches to their tests.

## Known limitations

These are recorded with their reasons in [docs/VERIFICATION.md](docs/VERIFICATION.md):
- One row written outside the API with invalid data breaks the whole list (#6).
- Clicking Edit or Delete while a save is in flight can apply the result to the wrong form (#7).
- Values of 1e21 or more show in exponent notation (#10).
- The demo logos need Vite on port 5173 (#11).
- An open page does not regroup a campaign that starts or ends until it is reloaded (#14).
