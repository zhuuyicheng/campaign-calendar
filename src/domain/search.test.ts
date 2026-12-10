import { describe, expect, it } from "vitest";
import type { Campaign } from "./campaign";
import { searchCampaigns } from "./search";

function campaign(id: string, merchant_name: string, start_at: string, end_at: string): Campaign {
  return {
    id,
    merchant_name,
    logo_url: null,
    cashback: { type: "percent", value: 5, up_to: false },
    previous_cashback: null,
    start_at,
    end_at,
  };
}

// Seen from 2026-12-15: one live, one upcoming, one ended Zalora campaign, and a Lazada one.
const campaigns = [
  campaign("live", "Zalora", "2026-12-01T00:00:00+08:00", "2026-12-31T23:59:59+08:00"),
  campaign("upcoming", "ZALORA Men", "2027-01-01T00:00:00+08:00", "2027-01-31T23:59:59+08:00"),
  campaign("ended", "New Zalora", "2026-11-01T00:00:00+08:00", "2026-11-30T23:59:59+08:00"),
  campaign("other", "Lazada", "2026-12-01T00:00:00+08:00", "2026-12-31T23:59:59+08:00"),
];

describe("searchCampaigns (CAL-4)", () => {
  it("CAL-4.1 '  ZAL ' matches trimmed, case-insensitive substrings in every group", () => {
    expect(searchCampaigns(campaigns, "  ZAL ").map((c) => c.id)).toEqual(["live", "upcoming", "ended"]);
  });

  it("CAL-4.2 a query that matches nothing returns no campaigns", () => {
    expect(searchCampaigns(campaigns, "shopee")).toEqual([]);
  });
});
