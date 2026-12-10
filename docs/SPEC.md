# Campaign calendar: spec

The agreed contract for building [BRIEF.md](BRIEF.md). Test titles carry the IDs below; a changed decision
updates this file in the same commit. **Verified by:** U = unit test (`src/domain`), A = API test against
the test database, DB = CHECK constraint, M = step in [CHECKLIST.md](CHECKLIST.md).

## 1. Requirements (API-1 to API-7 are in §4)

| ID | Requirement | Verified by |
| :-- | :-- | :-- |
| R1 | Cashback shows in exactly four formats: `5%`, `Up to 8%`, `S$3`, `Up to S$10`. Fixed amounts show cents only when not whole: `S$2.50`. | U |
| R2 | A campaign is upsized when `previous_cashback` is not null. Its cashback must then be the same type (percent or fixed) and higher. | U, A, DB |
| R3 | All times are SGT (UTC+8). A campaign is live from `start_at` up to and including `end_at`. | U, A |
| R4 | Status (`upcoming`, `live` or `ended`) is derived from the current time and never stored. | U |
| R5 | `end_at` must be after `start_at`. | U, A, DB |
| CAL-1 | The calendar (`/`) shows each campaign's logo (an initial-letter placeholder when null or broken), merchant name, cashback, start and end. | M |
| CAL-2 | An upsized campaign shows its cashback and the previous cashback struck through. | M |
| CAL-3 | Agenda order: Live (ending soonest first), then Upcoming (starting soonest first), then Ended (most recently ended first). | U, M |
| CAL-4 | Search filters by merchant name as you type: trimmed, case-insensitive substring, across all groups. When nothing matches, a "No campaigns match" line shows. | U, M |
| CAL-5 | Times show in SGT whatever the browser's time zone. | U |
| CMS-1 | The CMS (`/cms`) lists every campaign in the API's order, with merchant name, cashback, dates, Edit and Delete. | M |
| CMS-2 | Create and Edit share one form with every contract field; an "Upsized" checkbox shows the previous-cashback fields. | M |
| CMS-3 | Start and end are entered in SGT (labelled) whatever the browser's time zone. | U, M |
| CMS-4 | Invalid input is rejected with a message beside each failing field (R2, R5, A1–A6); the form keeps what was typed. | U, A, M |
| CMS-5 | Delete asks for confirmation; the list refreshes after every save or delete. | M |

## 2. Assumptions

We reject only what breaks R1–R5 or the data contract, plus the basic checks in A1–A6.

- **A1** Values have at most 2 decimals; percent drops trailing zeros (`2.5%`). *Rates like 2.5% are common.*
- **A2** Every value is above 0. *Zero isn't cashback.*
- **A3** R2 checks type first, then compares `value` only; `up_to` may differ (`5%` → `Up to 8%` is valid). *The brief defines type as percent or fixed.*
- **A4** The API takes ISO 8601 times with an explicit offset (`Z` or `±HH:MM`), seconds optional, no fractions, years 1000–9999 in SGT, and always returns `+08:00`. *An offset makes the instant unambiguous; nothing is silently rounded; the `+08:00` form is always a valid time.*
- **A5** `merchant_name` is trimmed and must not be blank. *A blank name is useless.*
- **A6** `logo_url` is null or an `http(s)` URL; a blank form field sends null. *No upload; blocks `javascript:` URLs.*
- **A7** Status compares to the whole second: a campaign ending `23:59:59` is live through `23:59:59.999`. *Stored times are whole seconds.*
- **A8** Times may be in the past (ended campaigns can be created and edited), and a merchant may have several campaigns, even overlapping ones. *Neither breaks a rule; status handles the past.*
- **A9** `id` is a server-generated UUID; `id` and unknown fields in request bodies are ignored. *The contract only needs a string.*
- **A10** The API returns the contract shape without status. The browser loads every campaign and computes status, groups, order and search with the shared domain code; no pagination. *Status depends on when you look; the dataset is small.*
- **A11** Dates show as `1 Dec 2026, 00:00` (24-hour) with an "SGT" label. *Unambiguous; the brief says SGT.*
- **A12** Ties within an agenda group break by merchant name, then `id`. *Deterministic, so testable.*
- **A13** Only the server validates; the form shows the API's field messages. *One rule set, one path to verify.*
- **A14** No login; one staff role; last write wins; delete is permanent after a browser confirm. *The brief rules out login.*

## 3. Test cases

Unit tests unless marked **A**; API tests repeat R2.3, R2.5, R3.1 and R5.2 to prove they hold end to end.
Window for R3: start `2026-12-01T00:00:00+08:00`, end `2026-12-31T23:59:59+08:00`.

| Case | Input | Expected |
| :-- | :-- | :-- |
| R1.1 | `percent`, `5`, not up to | `5%` |
| R1.2 | `percent`, `8`, up to | `Up to 8%` |
| R1.3 | `fixed`, `3`, not up to | `S$3` |
| R1.4 | `fixed`, `10`, up to | `Up to S$10` |
| R1.5 | fixed 2.5; fixed 0.05; fixed 2.1 | `S$2.50` (not `S$2.5`); `S$0.05`; `S$2.10` |
| R1.6 | percent 2.5; percent 12.5, up to | `2.5%`; `Up to 12.5%` |
| R2.1 | `previous_cashback` null | valid, not upsized |
| R2.2 | the brief's example: percent 12 up to, previous percent 8 up to | valid, upsized |
| R2.3 | percent 8 or 5, previous percent 8 | `cashback.value`: "Must be higher than the previous cashback (8%)" |
| R2.4 | fixed 2.51, previous fixed 2.50; up to 8%, previous 5% | valid (one cent higher); valid (A3) |
| R2.5 | fixed 10, previous percent 5 | only `previous_cashback.type`: "Must match the cashback type (fixed)" |
| R2.6 **A** | raw SQL insert breaking either R2 rule | rejected by CHECK `r2_same_type` or `r2_higher` |
| R3.1 | `2026-11-30T16:00:00Z`; `2026-12-01T09:30+08:00` | `2026-12-01T00:00:00+08:00`; `2026-12-01T09:30:00+08:00` |
| R3.2 | `2026-12-01T00:00:00`; `2026-02-30T00:00:00+08:00`; `…T24:00:00+08:00`; `…T00:00:00.5+08:00`; `9999-12-31T23:00:00-08:00` (year 10000 in SGT) | each: "Use a valid date and time with an offset, e.g. 2026-12-01T00:00:00+08:00" |
| R3.3 | now = start − 1 s; = start; = end | `upcoming`; `live`; `live` |
| R3.4 | now = end + 999 ms; = end + 1 s | `live` (A7); `ended` |
| R3.5 | end shown by code running under `TZ=America/New_York` | `31 Dec 2026, 23:59` (CAL-5) |
| R4.1 | now `2026-11-15T12:00:00+08:00`; `2026-12-15T04:00:00Z`; `2027-01-15T12:00:00+08:00` | `upcoming`; `live`; `ended` |
| R5.1 | end = start + 1 s; start `2026-12-01T00:00:00+08:00`, end `2026-11-30T16:00:01Z` | valid; valid (instants are compared, not text) |
| R5.2 | end = start; end a day before start | `end_at`: "Must be after the start" |
| R5.3 **A** | raw SQL insert with end ≤ start | rejected by CHECK `r5_end_after_start` |
| CMS-3.1 | form value `2026-12-01T09:30`; instant `2026-12-01T01:30:00Z` into the form | sends `2026-12-01T09:30:00+08:00`; shows `2026-12-01T09:30:00` |
| CMS-4.1 | value 0; previous value -1 | `cashback.value`; `previous_cashback.value`: "Must be more than 0" (A2) |
| CMS-4.2 | fixed 2.55; fixed 2.555, 2.000000001, 0.000000001 | valid (2.55 × 100 isn't a whole number in floating point); "At most 2 decimal places" |
| CMS-4.3 | name of only spaces; logo `javascript:alert(1)` | "Required"; "Must start with http:// or https://" |
| CMS-4.4 | blank name, value 0 and end before start together | `merchant_name` "Required"; `cashback.value` "Must be more than 0"; `end_at` "Must be after the start" (R5 runs once its fields are valid) |
| CMS-4.5 | value null; previous value null (a blank form field) | `cashback.value`; `previous_cashback.value`: "Required" |
| CAL-3.1 | live, upcoming and ended campaigns mixed | groups Live, Upcoming, Ended; live by end ascending, upcoming by start ascending, ended by end descending |
| CAL-3.2 | two campaigns with the same time in one group | ordered by merchant name, then `id` (A12) |
| CAL-4.1 | query `"  ZAL "` over campaigns in every group | trimmed, case-insensitive substring matches from every group |
| CAL-4.2 | a query that matches nothing | no campaigns (the "No campaigns match" line is a CHECKLIST step) |
| API-5.1 **A** | blank name, value 0 and end before start together | 400 with all three in `fields` |
| API-6.1 **A** | POST the brief's example campaign without its `id`, then `GET /api/campaigns` | the listed campaign equals the brief's example in every field except `id` |

## 4. API and storage

JSON under `/api`. A campaign is the brief's data-contract object. POST and PUT take one without `id`;
`logo_url` and `previous_cashback` may be null or left out (= null). PUT replaces the whole campaign.

| ID | Request | Responses |
| :-- | :-- | :-- |
| API-1 | `GET /api/campaigns` | 200: every campaign, by `start_at`, then `id` |
| API-2 | `POST /api/campaigns` | 201: the created campaign with its new `id` · 400 |
| API-3 | `PUT /api/campaigns/:id` | 200: the updated campaign · 400 · 404 |
| API-4 | `DELETE /api/campaigns/:id` | 204, no body · 404 |
| API-5 | any invalid POST or PUT body | 400 naming every failing field at once; R2 and R5 are checked once their fields are valid |
| API-6 | any campaign in a response | contract shape: values are JSON numbers (`2.5`, not `"2.50"`), times end `+08:00`, nulls stay null |
| API-7 | unknown or malformed `id` · invalid JSON · any other client error (e.g. unsupported content type, body too large) · anything unexpected | 404 · 400 · its own 4xx status (415, 413) with an `error` body · 500 `{"error": "Internal server error"}`, no stack trace |

Every error body has `error`; a validation error adds `fields`, one message per dot path into the body:

```json
{ "error": "Validation failed", "fields": { "end_at": "Must be after the start",
  "cashback.value": "Must be higher than the previous cashback (Up to 8%)" } }
```

Table `campaigns` (`db/schema.sql`). `--` comments mark rules the database also enforces; a NULL CHECK passes, so R2
bites only on upsized rows. Not enforced there: R1, R3–R4, A1 and A4. Values are plain `numeric`: no storage upper limit.

```sql
CREATE TABLE campaigns (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_name  text NOT NULL CHECK (merchant_name ~ '\S'),                                 -- A5
  logo_url       text CHECK (logo_url ~ '^https?://'),                                       -- A6
  cashback_type  text NOT NULL CHECK (cashback_type IN ('percent', 'fixed')),
  cashback_value numeric NOT NULL CHECK (cashback_value > 0),                                -- A2
  cashback_up_to boolean NOT NULL,
  prev_type text, prev_value numeric CHECK (prev_value > 0), prev_up_to boolean,            -- previous_cashback
  start_at       timestamptz NOT NULL, end_at timestamptz NOT NULL,
  CONSTRAINT prev_all_or_none CHECK (num_nulls(prev_type, prev_value, prev_up_to) IN (0, 3)),
  CONSTRAINT r2_same_type CHECK (prev_type = cashback_type),                                 -- R2
  CONSTRAINT r2_higher CHECK (cashback_value > prev_value),                                  -- R2
  CONSTRAINT r5_end_after_start CHECK (end_at > start_at)                                    -- R5
);
```

## 5. Definition of done

- `npm test` (unit and API tests, Postgres up) and `npm run check` (typecheck and unit tests, no database) are green
  on a fresh clone. Tests run under `TZ=America/New_York`, so any use of local time fails.
- Every ID in §1 and §4 is named by a test title or a CHECKLIST.md step, and no test names an ID missing from here.
- CHECKLIST.md passed on seeded data; each step dated; no console or server errors.
- This spec matches the build; the README goes from clone to running app and green tests in ≤ 5 commands.
- Each §6 phase is its own commit, made with green checks.

## 6. Build order

Each phase: write its tests from §3 first and watch them fail, implement, get `npm test` green, commit.

| Phase | Scope | IDs | ≈ min |
| :-- | :-- | :-- | :-- |
| P0 | Scaffold: `npm run check` and `npm test` scripts, strict tsconfig, Vite with `/api` proxy, Vitest unit and api projects, Postgres 16 in Docker on 5433 plus a test database, a short CLAUDE.md in each of `src/domain`, `src/server` and `src/web`, a guard test that tests don't run in SGT | | 20 |
| P1 | Domain rules: cashback formatting, input validation, time parsing and SGT display, status, agenda and search | R1–R5, CAL-3/4/5, CMS-3/4 | 35 |
| P2 | API, database and seed data (relative to now, covering every group and cashback format) | API-1…7, R2.6, R5.3 | 35 |
| P3 | Calendar and CMS pages, plus CHECKLIST.md | CAL-1…5, CMS-1…5 | 40 |
| P4 | README and a full checklist run | all | 15 |
