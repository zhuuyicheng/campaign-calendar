# domain

Every business rule as pure TypeScript functions, imported by the server and the web app. Nothing else may re-implement them.

- `campaign.ts` is the data contract from BRIEF.md. Change it only when the contract changes.
- One file per concept (`cashback.ts`, `status.ts`, `time.ts`, …) and the Zod schemas in `schema.ts`: `campaignInputSchema`, which the server validates requests with, and `campaignSchema`, `campaignListSchema` and `apiErrorSchema`, which the web app validates responses with.

## Invariants

- Pure: no I/O, no fetch, no database, no React, no imports from `src/server` or `src/web`.
- Never read the clock. Functions that depend on time take `now` as an argument.
- Never use local-time APIs (`getHours`, `toLocaleString` without a zone, `new Date("…")` without an offset). Every time is SGT (UTC+8).
- Validation messages are exactly the texts in SPEC §3; field keys are dot paths (`cashback.value`).
- Format SGT dates by hand: UTC plus 8 hours (Singapore has no daylight saving). `Intl` output differs between Node and browsers.

## Tests

- `src/domain/<concept>.test.ts`; each title starts with its SPEC ID (`R1.5 …`, `CAL-3 …`).
- `npm run check` (typecheck and unit tests, under `TZ=America/New_York`).

## SPEC sections

- §1: R1–R5, CAL-3, CAL-4, CAL-5, CMS-3, CMS-4
- §2: A1–A8, A11, A12
- §3: every case not marked **A**
