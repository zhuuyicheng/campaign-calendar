import type { CampaignInput } from "../domain/campaign";
import { toSgtIso } from "../domain/time";

/** Where the web app serves the demo logos (`src/web/public/logos`) during `npm run dev`. */
export const DEMO_LOGO_BASE = "http://localhost:5173/logos/";

const DAY_MS = 24 * 60 * 60 * 1000;
const SGT_OFFSET_MS = 8 * 60 * 60 * 1000;

/** The brief's example campaign (BRIEF.md "Data contract"), without its id. Its dates are the brief's own. */
export const BRIEF_EXAMPLE: CampaignInput = {
  merchant_name: "Shoe Hub",
  logo_url: "https://example.com/logo.png",
  cashback: { type: "percent", value: 12, up_to: true },
  previous_cashback: { type: "percent", value: 8, up_to: true },
  start_at: "2026-12-01T00:00:00+08:00",
  end_at: "2026-12-31T23:59:59+08:00",
};

/**
 * Demo data for `npm run db:reset`. Every date except Shoe Hub's is counted in whole SGT days from
 * the day `now` falls on, so at any moment of that day the list has live, upcoming and ended campaigns.
 * Covers: all four cashback formats, S$2.50, 2.5%, an upsized percent and an upsized fixed campaign,
 * and every logo case on the calendar (CAL-1): demo logos served by the web app from
 * `src/web/public/logos`, one null logo (Bean & Brew) and one that never loads (Shoe Hub's example.com URL).
 */
export function seedCampaigns(now: Date): CampaignInput[] {
  const todaySgtMidnight = Math.floor((now.getTime() + SGT_OFFSET_MS) / DAY_MS) * DAY_MS - SGT_OFFSET_MS;
  const sgt = (ms: number) => toSgtIso(new Date(ms).toISOString().replace(".000Z", "Z")) ?? "";
  /** Midnight at the start of the day `fromDay` days from today, to 23:59:59 on day `toDay`. */
  const days = (fromDay: number, toDay: number) => ({
    start_at: sgt(todaySgtMidnight + fromDay * DAY_MS),
    end_at: sgt(todaySgtMidnight + (toDay + 1) * DAY_MS - 1000),
  });
  /** A demo logo in `src/web/public/logos`, served by the Vite dev server. */
  const logo = (slug: string) => `${DEMO_LOGO_BASE}${slug}.svg`;

  return [
    BRIEF_EXAMPLE,
    // Live
    {
      merchant_name: "Bean & Brew",
      logo_url: null,
      cashback: { type: "percent", value: 5, up_to: false },
      previous_cashback: null,
      ...days(-3, 4),
    },
    {
      merchant_name: "Gadget Garage",
      logo_url: logo("gadget-garage"),
      cashback: { type: "percent", value: 8, up_to: true },
      previous_cashback: null,
      ...days(-10, 10),
    },
    {
      merchant_name: "Fresh Basket",
      logo_url: logo("fresh-basket"),
      cashback: { type: "fixed", value: 3, up_to: false },
      previous_cashback: null,
      ...days(0, 2),
    },
    {
      merchant_name: "Glow Beauty",
      logo_url: logo("glow-beauty"),
      cashback: { type: "fixed", value: 15, up_to: true },
      previous_cashback: { type: "fixed", value: 10, up_to: true },
      ...days(-2, 12),
    },
    // Upcoming
    {
      merchant_name: "Page Turner Books",
      logo_url: logo("page-turner-books"),
      cashback: { type: "fixed", value: 2.5, up_to: false },
      previous_cashback: null,
      ...days(2, 16),
    },
    {
      merchant_name: "Travel Nest",
      logo_url: logo("travel-nest"),
      cashback: { type: "fixed", value: 10, up_to: true },
      previous_cashback: null,
      ...days(5, 19),
    },
    {
      merchant_name: "Pet Pantry",
      logo_url: logo("pet-pantry"),
      cashback: { type: "percent", value: 2.5, up_to: false },
      previous_cashback: null,
      ...days(9, 23),
    },
    // Ended
    {
      merchant_name: "Home Haven",
      logo_url: logo("home-haven"),
      cashback: { type: "percent", value: 6, up_to: true },
      previous_cashback: null,
      ...days(-14, -3),
    },
    {
      merchant_name: "Kicks Corner",
      logo_url: logo("kicks-corner"),
      cashback: { type: "fixed", value: 5, up_to: false },
      previous_cashback: null,
      ...days(-30, -1),
    },
  ];
}
