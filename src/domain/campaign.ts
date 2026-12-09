/**
 * The campaign data contract from docs/BRIEF.md ("Data contract").
 * The API sends and receives exactly this shape, and the server, the web app
 * and the tests all import these types. Change them only when the contract changes.
 */

/** "percent" values are percentages; "fixed" values are Singapore dollars (S$). */
export type CashbackType = "percent" | "fixed";

export interface Cashback {
  type: CashbackType;
  value: number;
  /** true puts "Up to" in front: "Up to 8%", "Up to S$10". */
  up_to: boolean;
}

export interface Campaign {
  id: string;
  merchant_name: string;
  /** null when the merchant has no logo. */
  logo_url: string | null;
  cashback: Cashback;
  /** The cashback before the upsize; null when the campaign is not upsized (R2). */
  previous_cashback: Cashback | null;
  /** ISO 8601 with a +08:00 offset, e.g. "2026-12-01T00:00:00+08:00" (R3). */
  start_at: string;
  /** Inclusive: the campaign is still live at exactly end_at (R3). */
  end_at: string;
}

/** What the CMS sends to create or update a campaign. The server assigns the id. */
export type CampaignInput = Omit<Campaign, "id">;

/** Derived from the current time, never stored (R4). */
export type CampaignStatus = "upcoming" | "live" | "ended";
