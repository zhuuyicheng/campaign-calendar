import type { Campaign } from "./campaign";

/** CAL-4: merchant name contains the trimmed query, case-insensitive. An empty query keeps everything. */
export function searchCampaigns(campaigns: readonly Campaign[], query: string): Campaign[] {
  const needle = query.trim().toLowerCase();
  return campaigns.filter((c) => c.merchant_name.toLowerCase().includes(needle));
}
