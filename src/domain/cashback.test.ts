import { describe, expect, it } from "vitest";
import { formatCashback, isUpsized } from "./cashback";

describe("formatCashback (R1)", () => {
  it("R1.1 percent, not up to: 5%", () => {
    expect(formatCashback({ type: "percent", value: 5, up_to: false })).toBe("5%");
  });

  it("R1.2 percent, up to: Up to 8%", () => {
    expect(formatCashback({ type: "percent", value: 8, up_to: true })).toBe("Up to 8%");
  });

  it("R1.3 fixed, not up to: S$3", () => {
    expect(formatCashback({ type: "fixed", value: 3, up_to: false })).toBe("S$3");
  });

  it("R1.4 fixed, up to: Up to S$10", () => {
    expect(formatCashback({ type: "fixed", value: 10, up_to: true })).toBe("Up to S$10");
  });

  it("R1.5 fixed with cents shows two decimals: S$2.50, S$0.05, S$2.10", () => {
    expect(formatCashback({ type: "fixed", value: 2.5, up_to: false })).toBe("S$2.50");
    expect(formatCashback({ type: "fixed", value: 0.05, up_to: false })).toBe("S$0.05");
    expect(formatCashback({ type: "fixed", value: 2.1, up_to: false })).toBe("S$2.10");
  });

  it("R1.6 percent drops trailing zeros: 2.5%, Up to 12.5%", () => {
    expect(formatCashback({ type: "percent", value: 2.5, up_to: false })).toBe("2.5%");
    expect(formatCashback({ type: "percent", value: 12.5, up_to: true })).toBe("Up to 12.5%");
  });
});

describe("isUpsized (R2)", () => {
  it("R2.1 previous_cashback null: not upsized", () => {
    expect(isUpsized({ previous_cashback: null })).toBe(false);
  });

  it("R2.2 the brief's example with a previous cashback: upsized", () => {
    expect(isUpsized({ previous_cashback: { type: "percent", value: 8, up_to: true } })).toBe(true);
  });
});
