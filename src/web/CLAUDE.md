# web

React pages served by Vite: the shopper calendar at `/` and the staff CMS at `/cms`. They load campaigns from `/api` and show them.

## Invariants

- Status, grouping, order, search, cashback text, date display and SGT form conversion all come from `src/domain`. Never re-implement them.
- Only the server validates (A13). The form shows the API's `fields` messages beside each field and keeps what was typed.
- The form never blocks a save in the browser (`noValidate`, `step="any"`, no `required` or `min`), so the server can name every failing field.
- Nothing depends on the browser's time zone. Dates show as `1 Dec 2026, 00:00` with an "SGT" label (A11).
- Talk to the API only through `/api` relative URLs (the Vite proxy handles dev).
- Parse every API response and error body with the domain's schemas (`campaignSchema`, `campaignListSchema`, `apiErrorSchema`).

## Tests

- The logic behind these pages is unit-tested in `src/domain` (`npm run check`). The form's mapping to and from the API body is unit-tested in `campaign-form.test.ts`.
- What is only visible on screen is a step in `docs/CHECKLIST.md`, named by its SPEC ID. Run it against seeded data with `npm run dev`.

## SPEC sections

- §1: CAL-1 to CAL-5, CMS-1 to CMS-5
- §2: A11, A13, A14
