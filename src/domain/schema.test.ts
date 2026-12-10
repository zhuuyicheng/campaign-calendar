import { describe, expect, expectTypeOf, it } from "vitest";
import type { z } from "zod";
import type { Campaign } from "./campaign";
import { apiErrorSchema, campaignInputSchema, campaignListSchema, campaignSchema, toFieldErrors } from "./schema";

/** The brief's example campaign, without its id. */
const example = {
  merchant_name: "Shoe Hub",
  logo_url: "https://example.com/logo.png",
  cashback: { type: "percent", value: 12, up_to: true },
  previous_cashback: { type: "percent", value: 8, up_to: true },
  start_at: "2026-12-01T00:00:00+08:00",
  end_at: "2026-12-31T23:59:59+08:00",
};

/** The field messages for an input, or {} when it is valid. */
function errorsFor(input: unknown): Record<string, string> {
  const result = campaignInputSchema.safeParse(input);
  return result.success ? {} : toFieldErrors(result.error);
}

const notUpsized = { ...example, previous_cashback: null };
const timeMessage = "Use a valid date and time with an offset, e.g. 2026-12-01T00:00:00+08:00";

describe("campaignInputSchema: R2 upsize", () => {
  it("R2.1 previous_cashback null: valid", () => {
    const result = campaignInputSchema.safeParse(notUpsized);
    expect(result.success).toBe(true);
    expect(result.data?.previous_cashback).toBeNull();
  });

  it("R2.2 the brief's example (Up to 12% from Up to 8%): valid", () => {
    expect(errorsFor(example)).toEqual({});
  });

  it("R2.3 percent 8 or 5 after percent 8: Must be higher than the previous cashback (8%)", () => {
    const previous = { type: "percent", value: 8, up_to: false };
    for (const value of [8, 5]) {
      expect(
        errorsFor({ ...example, cashback: { type: "percent", value, up_to: false }, previous_cashback: previous }),
      ).toEqual({ "cashback.value": "Must be higher than the previous cashback (8%)" });
    }
  });

  it("R2.4 one cent higher is valid; up_to may differ (A3)", () => {
    expect(
      errorsFor({
        ...example,
        cashback: { type: "fixed", value: 2.51, up_to: false },
        previous_cashback: { type: "fixed", value: 2.5, up_to: false },
      }),
    ).toEqual({});
    expect(
      errorsFor({
        ...example,
        cashback: { type: "percent", value: 8, up_to: true },
        previous_cashback: { type: "percent", value: 5, up_to: false },
      }),
    ).toEqual({});
  });

  it("R2.5 fixed 10 after percent 5: only previous_cashback.type, Must match the cashback type (fixed)", () => {
    expect(
      errorsFor({
        ...example,
        cashback: { type: "fixed", value: 10, up_to: false },
        previous_cashback: { type: "percent", value: 5, up_to: false },
      }),
    ).toEqual({ "previous_cashback.type": "Must match the cashback type (fixed)" });
  });
});

describe("campaignInputSchema: R3 times", () => {
  it("R3.1 any offset is stored as +08:00", () => {
    const result = campaignInputSchema.parse({
      ...notUpsized,
      start_at: "2026-11-30T16:00:00Z",
      end_at: "2026-12-01T09:30+08:00",
    });
    expect(result.start_at).toBe("2026-12-01T00:00:00+08:00");
    expect(result.end_at).toBe("2026-12-01T09:30:00+08:00");
  });

  it("R3.2 no offset, impossible date, 24:00, fractions: Use a valid date and time with an offset", () => {
    for (const bad of [
      "2026-12-01T00:00:00",
      "2026-02-30T00:00:00+08:00",
      "2026-12-01T24:00:00+08:00",
      "2026-12-01T00:00:00.5+08:00",
    ]) {
      expect(errorsFor({ ...notUpsized, start_at: bad })).toEqual({ start_at: timeMessage });
      expect(errorsFor({ ...notUpsized, end_at: bad })).toEqual({ end_at: timeMessage });
    }
  });
});

describe("campaignInputSchema: R5 end after start", () => {
  it("R5.1 end one second after start is valid; instants are compared, not text", () => {
    expect(
      errorsFor({ ...notUpsized, start_at: "2026-12-01T00:00:00+08:00", end_at: "2026-12-01T00:00:01+08:00" }),
    ).toEqual({});
    expect(
      errorsFor({ ...notUpsized, start_at: "2026-12-01T00:00:00+08:00", end_at: "2026-11-30T16:00:01Z" }),
    ).toEqual({});
  });

  it("R5.2 end equal to start or a day before: Must be after the start", () => {
    for (const end_at of ["2026-12-01T00:00:00+08:00", "2026-11-30T00:00:00+08:00"]) {
      expect(errorsFor({ ...notUpsized, start_at: "2026-12-01T00:00:00+08:00", end_at })).toEqual({
        end_at: "Must be after the start",
      });
    }
  });
});

describe("campaignInputSchema: CMS-4 field messages", () => {
  it("CMS-4.1 value 0 and previous value -1: Must be more than 0 (A2)", () => {
    expect(errorsFor({ ...notUpsized, cashback: { type: "percent", value: 0, up_to: false } })).toEqual({
      "cashback.value": "Must be more than 0",
    });
    expect(
      errorsFor({ ...example, previous_cashback: { type: "percent", value: -1, up_to: false } }),
    ).toEqual({ "previous_cashback.value": "Must be more than 0" });
  });

  it("CMS-4.2 fixed 2.55 is valid; fixed 2.555: At most 2 decimal places (A1)", () => {
    expect(errorsFor({ ...notUpsized, cashback: { type: "fixed", value: 2.55, up_to: false } })).toEqual({});
    expect(errorsFor({ ...notUpsized, cashback: { type: "fixed", value: 2.555, up_to: false } })).toEqual({
      "cashback.value": "At most 2 decimal places",
    });
  });

  it("CMS-4.2 tiny extra decimals: 2.000000001 and 0.000000001: At most 2 decimal places (A1)", () => {
    for (const value of [2.000000001, 0.000000001]) {
      expect(errorsFor({ ...notUpsized, cashback: { type: "fixed", value, up_to: false } })).toEqual({
        "cashback.value": "At most 2 decimal places",
      });
    }
  });

  it("CMS-4.3 name of only spaces: Required; logo javascript:alert(1): Must start with http:// or https://", () => {
    expect(errorsFor({ ...notUpsized, merchant_name: "   " })).toEqual({ merchant_name: "Required" });
    expect(errorsFor({ ...notUpsized, logo_url: "javascript:alert(1)" })).toEqual({
      logo_url: "Must start with http:// or https://",
    });
  });

  it("CMS-4.5 blank (null) cashback value; blank (null) previous value: Required", () => {
    expect(errorsFor({ ...notUpsized, cashback: { type: "percent", value: null, up_to: false } })).toEqual({
      "cashback.value": "Required",
    });
    expect(
      errorsFor({ ...example, previous_cashback: { type: "percent", value: null, up_to: true } }),
    ).toEqual({ "previous_cashback.value": "Required" });
  });

  it("API-5 R2 is still checked when merchant_name also fails", () => {
    expect(
      errorsFor({
        ...example,
        merchant_name: "",
        cashback: { type: "percent", value: 5, up_to: false },
        previous_cashback: { type: "percent", value: 8, up_to: false },
      }),
    ).toEqual({
      merchant_name: "Required",
      "cashback.value": "Must be higher than the previous cashback (8%)",
    });
  });

  it("API-5 safeParse of a non-object (null, \"x\", 5, []) returns a failure and never throws", () => {
    for (const input of [null, "x", 5, []]) {
      expect(campaignInputSchema.safeParse(input).success).toBe(false);
    }
    expect(campaignListSchema.safeParse([null]).success).toBe(false);
  });

  it("CMS-4.4 blank name, value 0 and end before start together: all three messages", () => {
    expect(
      errorsFor({
        ...notUpsized,
        merchant_name: "",
        cashback: { type: "percent", value: 0, up_to: false },
        start_at: "2026-12-01T00:00:00+08:00",
        end_at: "2026-11-30T00:00:00+08:00",
      }),
    ).toEqual({
      merchant_name: "Required",
      "cashback.value": "Must be more than 0",
      end_at: "Must be after the start",
    });
  });
});

describe("campaignSchema and apiErrorSchema: API responses", () => {
  const withId = { id: "c1", ...example };

  it("API-6 the brief's example with its id parses unchanged", () => {
    expect(campaignSchema.parse(withId)).toEqual(withId);
    expect(campaignListSchema.parse([withId])).toEqual([withId]);
  });

  it("API-6 a campaign without an id is rejected", () => {
    expect(campaignSchema.safeParse(example).success).toBe(false);
  });

  it("API-6 the schema's output type is exactly the Campaign contract type", () => {
    expectTypeOf<z.output<typeof campaignSchema>>().toEqualTypeOf<Campaign>();
  });

  it("API-5 the error body parses with and without fields", () => {
    const body = {
      error: "Validation failed",
      fields: { end_at: "Must be after the start", "cashback.value": "Must be higher than the previous cashback (Up to 8%)" },
    };
    expect(apiErrorSchema.parse(body)).toEqual(body);
    expect(apiErrorSchema.parse({ error: "Campaign not found" })).toEqual({ error: "Campaign not found" });
    expect(apiErrorSchema.safeParse({ fields: {} }).success).toBe(false);
  });
});
