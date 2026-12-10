import type { Campaign, CampaignStatus } from "./campaign";
import { instantMs } from "./time";

/**
 * R3, R4, A7: derived from `now`, never stored. Live from start_at up to and including end_at,
 * compared to the whole second, so a campaign ending 23:59:59 is live through 23:59:59.999.
 */
export function getStatus(campaign: Pick<Campaign, "start_at" | "end_at">, now: Date): CampaignStatus {
  const second = Math.floor(now.getTime() / 1000) * 1000;
  if (second < instantMs(campaign.start_at)) return "upcoming";
  if (second <= instantMs(campaign.end_at)) return "live";
  return "ended";
}
