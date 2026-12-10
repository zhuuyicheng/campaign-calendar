import { describe, expect, it } from "vitest";
import type { Campaign } from "./campaign";
import { groupCampaigns } from "./agenda";

const now = new Date(Date.parse("2026-12-15T12:00:00+08:00"));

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

/** The ids in each group, keyed by status, in the order the groups come back. */
function idsByGroup(campaigns: Campaign[]): [string, string[]][] {
  return groupCampaigns(campaigns, now).map((g) => [g.status, g.campaigns.map((c) => c.id)]);
}

describe("groupCampaigns (CAL-3)", () => {
  it("CAL-3.1 Live ending soonest first, then Upcoming starting soonest, then Ended most recent first", () => {
    const campaigns = [
      campaign("ended-old", "A", "2026-11-01T00:00:00+08:00", "2026-11-10T00:00:00+08:00"),
      campaign("upcoming-late", "B", "2027-01-10T00:00:00+08:00", "2027-01-20T00:00:00+08:00"),
      campaign("live-late", "C", "2026-12-01T00:00:00+08:00", "2026-12-19T20:00:00Z"),
      campaign("ended-recent", "D", "2026-11-01T00:00:00+08:00", "2026-12-14T00:00:00+08:00"),
      campaign("upcoming-soon", "E", "2026-12-20T00:00:00+08:00", "2027-01-20T00:00:00+08:00"),
      // Ends 4 h before live-late, but sorts after it as text: order must compare instants.
      campaign("live-soon", "F", "2026-12-10T00:00:00+08:00", "2026-12-20T00:00:00+08:00"),
    ];
    expect(idsByGroup(campaigns)).toEqual([
      ["live", ["live-soon", "live-late"]],
      ["upcoming", ["upcoming-soon", "upcoming-late"]],
      ["ended", ["ended-recent", "ended-old"]],
    ]);
  });

  it("CAL-3.2 ties break by merchant name, then id (A12)", () => {
    const start = "2026-12-01T00:00:00+08:00";
    const end = "2026-12-31T23:59:59+08:00";
    const campaigns = [
      campaign("b", "Zalora", start, end),
      campaign("c", "Lazada", start, end),
      campaign("a", "Zalora", start, end),
    ];
    expect(idsByGroup(campaigns)).toEqual([
      ["live", ["c", "a", "b"]],
      ["upcoming", []],
      ["ended", []],
    ]);
  });
});
