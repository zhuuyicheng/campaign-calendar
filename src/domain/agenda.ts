import type { Campaign, CampaignStatus } from "./campaign";
import { getStatus } from "./status";
import { instantMs } from "./time";

export interface AgendaGroup {
  status: CampaignStatus;
  campaigns: Campaign[];
}

/** Code-unit order: deterministic and the same in every runtime and locale. */
function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** A12: ties break by merchant name, then id. */
function byTieBreak(a: Campaign, b: Campaign): number {
  return compareText(a.merchant_name, b.merchant_name) || compareText(a.id, b.id);
}

const byEndAscending = (a: Campaign, b: Campaign) =>
  instantMs(a.end_at) - instantMs(b.end_at) || byTieBreak(a, b);
const byStartAscending = (a: Campaign, b: Campaign) =>
  instantMs(a.start_at) - instantMs(b.start_at) || byTieBreak(a, b);
const byEndDescending = (a: Campaign, b: Campaign) =>
  instantMs(b.end_at) - instantMs(a.end_at) || byTieBreak(a, b);

/**
 * CAL-3: Live (ending soonest first), then Upcoming (starting soonest first), then Ended
 * (most recently ended first). Always all three groups, in that order; a group may be empty.
 */
export function groupCampaigns(campaigns: readonly Campaign[], now: Date): AgendaGroup[] {
  const inGroup = (status: CampaignStatus) => campaigns.filter((c) => getStatus(c, now) === status);
  return [
    { status: "live", campaigns: inGroup("live").sort(byEndAscending) },
    { status: "upcoming", campaigns: inGroup("upcoming").sort(byStartAscending) },
    { status: "ended", campaigns: inGroup("ended").sort(byEndDescending) },
  ];
}
