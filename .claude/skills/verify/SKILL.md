---
name: verify
description: Run the typecheck and every test suite (starting Postgres if needed), then map the requirement IDs the current change touches to the tests that cover them. Reports Ran, Result and Gaps.
---

# /verify

Prove the current change works. Run real commands and report what they printed; never claim a result you didn't see.

## 1. Make sure Postgres is up

Run `docker compose ps --status running --services`. If `db` is not listed, run `npm run db:up` and wait for it to report healthy. If Docker itself isn't running, say so, still run step 2's typecheck and unit tests, and list the API tests as not run under Gaps.

## 2. Run the checks, in order

1. `npm run check`: typecheck and unit tests (includes the timezone guard).
2. `npm run test:int`: API tests against the test database.

Run the second even if the first fails, so the report is complete. Don't change code or tests in this skill.

## 3. Find the requirement IDs this change touches

- Changed files: `git status --short` and `git diff HEAD --stat` (staged, unstaged and untracked).
- IDs touched: IDs named in the changed files (test titles, comments) plus the IDs SPEC assigns to the code that changed (see each module's `CLAUDE.md`, "SPEC sections").
- For each ID, find the covering test titles with `grep -rn "<ID>" src docs/CHECKLIST.md`. Check that a test of the kind SPEC's "Verified by" column asks for (U, A, DB, M) exists and ran.

## 4. Report in exactly three parts

**Ran**: each command, with its exit status and the pass/fail counts it printed.

**Result**: PASS or FAIL. Then a table: ID | Test(s) covering it (file and title) | Ran and passed? For a failure, the test name and the key lines of its error.

**Gaps**: IDs touched with no test or the wrong kind of test, suites that didn't run, and §3 cases for those IDs with no matching test. Write "none" if there are none.
