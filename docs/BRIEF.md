## Task

Build a small website with two parts:

1. **Campaign calendar (user view).** Shoppers browse merchant cashback campaigns and find deals quickly.
2. **Content Management System (CMS) (staff view).** Staff create, edit and delete campaigns.

Use any language, framework, and AI tools you like. **You must use AI tools to build this.** Work the way you normally work.

---

## Requirements

### Campaign calendar

Each campaign shows:

- merchant logo
- merchant name
- cashback (see formats below)
- for an upsized campaign: the new cashback, and the previous cashback struck through
- start and end date

Users can **search by merchant name**.

Present the campaigns so a user can browse them and find a deal easily. You decide what "easy to browse and find" means. Write down your assumptions.

### CMS

- Create, edit and delete campaigns.
- Validate input. Reject data that breaks the rules below, with a clear message.

### Out of scope

No login. No real file upload: a logo URL is enough. Any storage (memory, local file, SQLite, browser storage).

---

## Rules

1. **Cashback formats.** Exactly four:

   | Data                      | Display      |
   | :------------------------ | :----------- |
   | `percent`, `5`, not up to | `5%`         |
   | `percent`, `8`, up to     | `Up to 8%`   |
   | `fixed`, `3`, not up to   | `S$3`        |
   | `fixed`, `10`, up to      | `Up to S$10` |

   Fixed amounts show cents only when they are not whole: `S$2.50`, not `S$2.5`.

2. **Upsize.** A campaign is upsized when it has a previous cashback. The new cashback must be higher than the previous one and of the same type (percent or fixed).
3. **Time.** All times are Singapore time (SGT, UTC+8). A campaign is live from `start_at` up to and including `end_at`.
4. **Status** is derived from the current time: `upcoming`, `live`, or `ended`.
5. **Dates.** `end_at` must be after `start_at`.

---

## Data contract

```json
[
  {
    "id": "c1",
    "merchant_name": "Shoe Hub",
    "logo_url": "https://example.com/logo.png",
    "cashback": { "type": "percent", "value": 12, "up_to": true },
    "previous_cashback": { "type": "percent", "value": 8, "up_to": true },
    "start_at": "2026-12-01T00:00:00+08:00",
    "end_at": "2026-12-31T23:59:59+08:00"
  }
]
```

- `logo_url` can be `null`.
- `previous_cashback` is `null` when the campaign is not upsized.
- `type` is `percent` or `fixed`. Fixed values are in S$.

---

## The interview (15-30 minutes)

During the _Technical Assessment & AI Fluency_ interview, you are expected to share your screen, and show:

- **The app, working.**
- **Before you built it:** how you prompted, how you planned, which tools and skills you used.
- **While it was being built:** how you ran the agents, which models you picked and why, and how the AI checked and fixed its own work.
- **After:** how you fixed or changed things, how you knew it was done, and how you knew it works as expected.

Have these open and ready: your AI session history, any plan, spec or rules files (for example `CLAUDE.md` or `AGENTS.md`), your git log, and your tests.

Close any windows that show secrets or personal data before you share your screen.

---

## What we look for

We are interested in **how you work with AI**, not how polished the app looks. A plain app with a clear, well-checked process beats a beautiful app nobody verified.

There is no single right answer.
