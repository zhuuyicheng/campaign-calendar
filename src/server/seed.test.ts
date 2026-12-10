import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatCashback, isUpsized } from "../domain/cashback";
import { campaignInputSchema } from "../domain/schema";
import { getStatus } from "../domain/status";
import { DEMO_LOGO_BASE, seedCampaigns } from "./seed";

// Not a SPEC requirement: guards the demo data that `npm run db:reset` loads.
describe("seed data", () => {
  // Just after midnight, midday and the last second of an SGT day, including a month and year boundary.
  const moments = ["2026-12-10T00:00:00+08:00", "2026-12-10T12:34:56+08:00", "2027-01-01T23:59:59+08:00"];

  it.each(moments)("at %s has live, upcoming and ended campaigns that all pass the domain schema", (now) => {
    const at = new Date(now);
    const seeds = seedCampaigns(at);
    for (const seed of seeds) expect(campaignInputSchema.safeParse(seed).success).toBe(true);
    const statuses = new Set(seeds.map((seed) => getStatus(seed, at)));
    expect(statuses).toEqual(new Set(["live", "upcoming", "ended"]));
  });

  it("covers every cashback format, S$2.50, an upsized percent and fixed campaign and a null logo", () => {
    const seeds = seedCampaigns(new Date("2026-12-10T12:00:00+08:00"));
    const shown = seeds.map((seed) => formatCashback(seed.cashback));
    expect(shown).toEqual(expect.arrayContaining(["5%", "Up to 8%", "S$3", "Up to S$10", "S$2.50"]));
    const upsizedTypes = seeds.filter(isUpsized).map((seed) => seed.cashback.type);
    expect(upsizedTypes).toEqual(expect.arrayContaining(["percent", "fixed"]));
    expect(seeds.some((seed) => seed.logo_url === null)).toBe(true);
    expect(seeds.map((seed) => seed.merchant_name)).toContain("Shoe Hub");
  });

  it("has one null logo, one logo that never loads, and a demo file for every other logo", () => {
    const logos = seedCampaigns(new Date("2026-12-10T12:00:00+08:00")).map((seed) => seed.logo_url);
    expect(logos.filter((url) => url === null)).toHaveLength(1);
    expect(logos.filter((url) => url?.startsWith("https://example.com/"))).toHaveLength(1);
    const demo = logos.filter((url): url is string => url?.startsWith(DEMO_LOGO_BASE) ?? false);
    expect(demo).toHaveLength(logos.length - 2);
    for (const url of demo) {
      const file = new URL(`../web/public/logos/${url.slice(DEMO_LOGO_BASE.length)}`, import.meta.url);
      expect(existsSync(file), url).toBe(true);
    }
  });
});
