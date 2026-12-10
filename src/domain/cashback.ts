import type { Campaign, Cashback } from "./campaign";

/** R1, A1: "5%", "Up to 8%", "S$3", "Up to S$10"; fixed shows cents only when not whole ("S$2.50"). */
export function formatCashback(cashback: Cashback): string {
  const amount =
    cashback.type === "percent"
      ? `${String(Number(cashback.value.toFixed(2)))}%`
      : `S$${Number.isInteger(cashback.value) ? String(cashback.value) : cashback.value.toFixed(2)}`;
  return cashback.up_to ? `Up to ${amount}` : amount;
}

/** R2: a campaign is upsized when it has a previous cashback. */
export function isUpsized(campaign: Pick<Campaign, "previous_cashback">): boolean {
  return campaign.previous_cashback !== null;
}

/** A value in hundredths, so 2.51 vs 2.50 compares exactly (values have at most 2 decimals, A1). */
function hundredths(value: number): number {
  return Math.round(value * 100);
}

/**
 * A1: true when the value has at most 2 decimals. Exact: rounding to 2 decimals must give back the
 * same number, so 2.55 passes (although 2.55 × 100 isn't whole in floating point) and 2.000000001 fails.
 */
export function hasAtMostTwoDecimals(value: number): boolean {
  return Number(value.toFixed(2)) === value;
}

/** R2, A3: compares `value` only; the caller checks the type first. */
export function isHigherCashback(current: Cashback, previous: Cashback): boolean {
  return hundredths(current.value) > hundredths(previous.value);
}
