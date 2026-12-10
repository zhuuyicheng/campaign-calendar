import { describe, expect, it } from "vitest";
import type { Campaign } from "../domain/campaign";
import { emptyForm, formFromCampaign, formToInput } from "./campaign-form";

// Runs under TZ=America/New_York (npm run check), so a round trip through the form proves no local time sneaks in.
const plain: Campaign = {
  id: "c1",
  merchant_name: "Bean & Brew",
  logo_url: null,
  cashback: { type: "percent", value: 2.5, up_to: false },
  previous_cashback: null,
  start_at: "2026-12-01T00:00:00+08:00",
  end_at: "2026-12-31T23:59:59+08:00",
};

const upsizedFixed: Campaign = {
  id: "c2",
  merchant_name: "Glow Beauty",
  logo_url: "http://localhost:5173/logos/glow-beauty.svg",
  cashback: { type: "fixed", value: 15, up_to: true },
  previous_cashback: { type: "fixed", value: 2.5, up_to: false },
  start_at: "2026-03-08T09:30:15+08:00",
  end_at: "2026-11-01T01:30:00+08:00",
};

describe("campaign form", () => {
  it.each([
    ["a plain campaign", plain],
    ["an upsized fixed campaign", upsizedFixed],
  ])("CMS-3 %s survives the form: same fields and the same SGT times", (_label, campaign) => {
    const { id: _id, ...input } = campaign;
    expect(formToInput(formFromCampaign(campaign))).toEqual(input);
  });

  it("CMS-3 the form shows times as SGT wall clocks", () => {
    const form = formFromCampaign(upsizedFixed);
    expect(form.start_at).toBe("2026-03-08T09:30:15");
    expect(form.end_at).toBe("2026-11-01T01:30:00");
  });

  it("CMS-4 a blank logo sends null (A6)", () => {
    expect(formToInput({ ...emptyForm(), logo_url: "   " }).logo_url).toBeNull();
  });

  it("CMS-4 a blank value sends null, so the server names the field instead of seeing 0", () => {
    const body = formToInput({ ...emptyForm(), upsized: true, cashback_value: "", previous_value: " " });
    expect(body.cashback.value).toBeNull();
    expect(body.previous_cashback?.value).toBeNull();
  });

  it("CMS-2 with Upsized off, previous_cashback is null even when its fields were filled", () => {
    const form = { ...formFromCampaign(upsizedFixed), upsized: false };
    expect(formToInput(form).previous_cashback).toBeNull();
  });
});
