# Manual checklist

The checks that can only be seen on screen, which [SPEC.md](SPEC.md) marks **M**. Each step is tagged with the IDs it covers. Write the date in "Passed on" when it passes (SPEC §5).

## Setup

1. `npm run db:up`
2. `npm run db:reset`: run it just before the checklist. Seed dates count from today, and the CMS steps change the data.
3. `npm run dev`, then open http://localhost:5173 (calendar) and http://localhost:5173/cms (CMS).
4. Keep DevTools open (Console and Network) throughout.

## Calendar (`/`)

### CAL-1a: a real logo · CAL-1
Every card shows a logo, the merchant name, the cashback, and its start and end dates followed by "SGT" (for example `1 Dec 2026, 00:00 – 31 Dec 2026, 23:59 SGT`). Gadget Garage, Glow Beauty and the other demo merchants show a coloured image logo.
Passed on: 2026-12-10

### CAL-1b: placeholder for a null logo · CAL-1
Bean & Brew has no logo. Its card shows a grey box with the letter **B**.
Passed on: 2026-12-10

### CAL-1c: placeholder for a broken logo · CAL-1
Shoe Hub's logo URL (`https://example.com/logo.png`) never loads. Its card shows a grey box with the letter **S**, with no broken-image icon.
Passed on: 2026-12-10

### CAL-2: upsized campaigns · CAL-2
- Shoe Hub shows `Up to 12%` followed by ~~`Up to 8%`~~, struck through.
- Glow Beauty shows `Up to S$15` followed by ~~`Up to S$10`~~, struck through.
- No other card shows a struck-through value.

Passed on: 2026-12-10

### CAL-3: agenda order · CAL-3
The groups appear in this order, each with its cards in this order:
- **Live:** Fresh Basket, Bean & Brew, Gadget Garage, Glow Beauty, Shoe Hub
- **Upcoming:** Page Turner Books, Travel Nest, Pet Pantry
- **Ended:** Kicks Corner, Home Haven

Shoe Hub has fixed dates (1 to 31 Dec 2026), so this order holds when run from 1 to 19 Dec 2026, right after `npm run db:reset`.
Passed on: 2026-12-10

### CAL-4a: search · CAL-4
- Type `  gLoW ` (with the spaces): only Glow Beauty shows, under Live.
- Type `o`: Live shows Glow Beauty and Shoe Hub; Upcoming shows Page Turner Books; Ended shows Kicks Corner and Home Haven. Nothing else shows.
- Clear the box: every campaign is back.

Passed on: 2026-12-10

### CAL-4b: no match · CAL-4
Type `zzz`. No groups show, and one line reads **No campaigns match**.
Passed on: 2026-12-10

### CAL-5: SGT whatever the browser's zone · CAL-5, A11
1. Note Shoe Hub's dates (`1 Dec 2026, 00:00 – 31 Dec 2026, 23:59 SGT`).
2. Open DevTools › More tools › Sensors and set Location to a zone far from Singapore (for example America/New_York).
3. Reload. The dates are unchanged and still labelled SGT.

Passed on: 2026-12-10

## CMS (`/cms`)

### CMS-1: the list · CMS-1
The table lists all 10 campaigns, each with merchant name, cashback, start (SGT), end (SGT), Edit and Delete. The order matches `http://localhost:5173/api/campaigns` (by start, then id).
Passed on: 2026-12-10

### CMS-2: one form for create and edit · CMS-2
- With no campaign selected, the form is titled "New campaign" and has every contract field: name, logo URL, cashback type, value and up to, an "Upsized" checkbox, start and end.
- Ticking **Upsized** shows the previous type, value and up-to fields; unticking it hides them.
- **Edit** on Glow Beauty fills the same form ("Edit Glow Beauty") with its values and Upsized ticked. **Cancel** goes back to "New campaign".

Passed on: 2026-12-10

### CMS-3: SGT entry · CMS-3
1. Keep the DevTools Sensors zone set to America/New_York.
2. Edit Bean & Brew. Its Start field shows the same wall-clock time the list shows (SGT).
3. Set Start to today at 09:30:00 and save. The list shows that day at `09:30`, and Edit shows `09:30:00` again.

Passed on: 2026-12-10

### CMS-4: server messages beside each field · CMS-4, R2, R5, A1, A2, A5, A6
Start a new campaign each time:
1. Leave the name blank, set value 0, and set an end before the start. Save. "Required" shows beside the name, "Must be more than 0" beside the value, and "Must be after the start" beside the end. Everything typed is still there.
2. Fill in a valid name, value and dates. Tick Upsized, set cashback percent 5 and previous percent 8. Save. "Must be higher than the previous cashback (8%)" shows beside the value.
3. Change the previous type to Fixed. Save. "Must match the cashback type (percent)" shows beside the previous type.
4. Set the value to `2.555`. Save. "At most 2 decimal places" shows beside the value.
5. Clear the cashback value. Save. "Required" shows beside the value.
6. Set the logo URL to `javascript:alert(1)`. Save. "Must start with http:// or https://" shows beside the logo URL.

Passed on: 2026-12-10

### CMS-5: delete and refresh · CMS-5, A14
1. **Delete** on Kicks Corner, then press **Cancel** in the confirm dialog. It is still listed.
2. **Delete** again, then press **OK**. It disappears from the list without a page reload.
3. A successful create or edit (see the end-to-end step) shows in the list at once, and the form goes back to "New campaign".

Passed on: 2026-12-10

## End to end

### E2E: a new campaign reaches the calendar · CMS-2, CMS-5, CAL-1, CAL-3, R1
1. In the CMS create "Test Mart": cashback Fixed, value `2.5`, Up to off, start yesterday at 00:00:00, end in a week. Leave the logo blank.
2. It appears in the list as `S$2.50`.
3. Open `/`. Test Mart shows under **Live** as `S$2.50` with a **T** placeholder, in end-date order within Live.

Passed on: 2026-12-10

## Console

### No unexpected errors
Across all steps above, the browser console and the `npm run dev` terminal show no errors, except the single expected one: the failed load (404) of Shoe Hub's `https://example.com/logo.png`.
Passed on: 2026-12-10
