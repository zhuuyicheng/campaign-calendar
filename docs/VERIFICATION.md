# Verification — 2026-12-10

These findings come from a spec audit (spec-auditor) and a correctness review (code-reviewer) of the whole project at commit `604a923`. Findings that both reports raised appear once here. The list is sorted worst first.

Checks at the time of the review: `npm run check` passed (57 unit tests) and `npm run test:int` passed (43 API tests), all under `TZ=America/New_York`.

Source: **SA** means the spec audit and **CR** means the code review. **Confirmed** means the problem was reproduced with a probe or checked directly in the code; **unconfirmed** means it was found by reading the code only.

| # | Severity | Where | Finding | Source |
|---|---|---|---|---|
| 1 | High | `src/server/database.ts:7` | **The API process crashes when Postgres drops an idle connection.** The `pg.Pool` has no `error` listener, so the pool emits an unhandled `'error'` event and the process exits with code 1. `tsx watch` does not restart it. To reproduce, make one request and then restart Postgres or run `pg_terminate_backend` on the idle client. Confirmed. | CR1 |
| 2 | Medium | `src/domain/cashback.ts:24` | **The A1 two-decimal check accepts values with more decimals.** `hasAtMostTwoDecimals` uses a fixed tolerance of 1e-6. As a result, `0.000000001`, `2.000000001` and `5.000000009` return 201 instead of 400 "At most 2 decimal places", and `1e-9` displays as `S$0.00` or `0%`. Confirmed. | CR2 |
| 3 | Medium | `docs/CHECKLIST.md`, repo root | **SPEC §5 definition of done is not met yet.** There is no README, and every "Passed on" line in the checklist is blank, so the on-screen-only IDs (CAL-1, CAL-2, CMS-1, CMS-2, CMS-5) have no recorded pass. This is expected before P4. | SA1 |
| 4 | Low–medium | `src/server/app.ts:26-31,41` | **API-7 deviation.** Fastify's own 4xx errors keep their status and message (for example 415 for a wrong content type, 413 for a body that is too large). API-7 lists only 404, 400 and 500. No test covers this. | SA2 |
| 5 | Low | `src/domain/schema.ts:55-63` | **`safeParse` throws on a non-object input instead of returning a failure.** The R2 `superRefine` still runs when the input is not an object. `campaignInputSchema.safeParse(null)`, `"x"`, `5`, `[]` and `campaignListSchema.safeParse([null])` all throw a `TypeError`. The API is protected by the check at `app.ts:15`, but the web app (`campaigns-api.ts:35`) is not. Confirmed. | CR3 |
| 6 | Low | `src/web/campaigns-api.ts:35`, `src/server/repository.ts:52` | **One bad stored row breaks the whole list.** The database does not enforce A1 or A4, so a row written by raw SQL (for example `cashback_value = 2.555`) passes every CHECK. That row makes `GET` return 500, or makes the calendar and the CMS fail to load. Staff then can't delete the row from the CMS. This only happens when rows are written outside the API. Unconfirmed. | SA7, CR5 |
| 7 | Low | `src/web/CmsPage.tsx:71-87` | **Race while a save is in flight.** Only the Save button is disabled. Edit, Cancel and Delete stay active, and when the save finishes its result is applied to whichever form is open by then. For example: save A, then click Edit on B. A success clears B's form, and a failure shows A's errors beside B's fields. Unconfirmed. | CR6 |
| 8 | Low | `src/server/seed.ts:7-8,28-29` | **A business rule is implemented outside `src/domain`.** The seed keeps its own `SGT_OFFSET_MS` and computes SGT midnight itself instead of using `src/domain/time.ts`. The output is currently correct. | SA3, CR7 |
| 9 | Low | `src/web/campaign-form.ts:73` | **The form trims a non-blank logo URL, which the API does not do.** `" https://x.png"` passes in the form but gets "Must start with http:// or https://" from the API. A6 only says a blank field sends null. This is also form-specific logic that lives outside the domain module. | CR7 |
| 10 | Low | `src/domain/cashback.ts:7-8` | **Very large values are formatted in exponent notation.** `1e21` shows as `S$1e+21` or `1e+21%`. SPEC sets no upper limit, so the API accepts these values. Confirmed. | CR4, SA8 |
| 11 | Low | `src/server/seed.ts:5` | **The demo logo URL is hard-coded.** `DEMO_LOGO_BASE` is `http://localhost:5173/logos/`, so the logos fall back to the letter placeholder if Vite runs on another host or port. | SA4 |
| 12 | Low | `src/web/CalendarPage.tsx:34` | **"No campaigns match" appears when there are no campaigns at all and the search box is empty.** | SA5 |
| 13 | Low (test gap) | `src/domain/schema.ts:63` | **No test shows that R2 still runs when an unrelated field fails** (for example `merchant_name`). API-5.1 and CMS-4.4 prove this only for R5. | SA6 |
| 14 | Info | `src/web/CalendarPage.tsx:20` | **Status is computed only at render time.** On an open page, a campaign that starts or ends stays in its old group until something re-renders the page. SPEC does not require live regrouping. | SA11, CR8 |
| 15 | Info | `src/domain/schema.ts:47`, `db/schema.sql:11` | **The logo URL check `^https?://` accepts a bare `http://` and rejects `HTTPS://`.** This matches A6 as written. | SA9 |
| 16 | Info | `src/server/app.ts:60-62` | **PUT checks the body before the id.** A PUT with a malformed id and an invalid body returns 400, not 404. SPEC does not say which check comes first. | SA10 |

Not counted as findings: the extras the audit listed under "built but not in SPEC". These are the demo logos, the "Body must be a JSON object" 400, the 404 for unknown routes, the links between the two pages, the "Could not load" banners and `seed.test.ts`. Whether to keep them is up to you.
