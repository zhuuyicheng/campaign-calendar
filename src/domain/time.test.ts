import { describe, expect, it } from "vitest";
import { formatSgt, instantMs, isoToSgtInput, parseInstant, sgtInputToIso, sgtMidnightMs, toSgtIso } from "./time";

describe("SGT time (R3, CAL-5, CMS-3)", () => {
  it("R3 sgtMidnightMs: the SGT midnight that starts the SGT day an instant falls on", () => {
    const midnight = instantMs("2026-12-10T00:00:00+08:00");
    expect(sgtMidnightMs(midnight)).toBe(midnight);
    expect(sgtMidnightMs(instantMs("2026-12-10T23:59:59+08:00"))).toBe(midnight);
    // 15:59:59Z is still 9 Dec in SGT; 16:00:00Z is already 10 Dec.
    expect(sgtMidnightMs(instantMs("2026-12-09T16:00:00Z"))).toBe(midnight);
    expect(sgtMidnightMs(instantMs("2026-12-09T15:59:59Z"))).toBe(instantMs("2026-12-09T00:00:00+08:00"));
  });

  it("R3.1 any offset is normalised to +08:00, seconds optional", () => {
    expect(toSgtIso("2026-11-30T16:00:00Z")).toBe("2026-12-01T00:00:00+08:00");
    expect(toSgtIso("2026-12-01T09:30+08:00")).toBe("2026-12-01T09:30:00+08:00");
  });

  it("R3.2 no offset, impossible dates, 24:00 and fractions are rejected", () => {
    expect(parseInstant("2026-12-01T00:00:00")).toBeNull();
    expect(parseInstant("2026-02-30T00:00:00+08:00")).toBeNull();
    expect(parseInstant("2026-12-01T24:00:00+08:00")).toBeNull();
    expect(parseInstant("2026-12-01T00:00:00.5+08:00")).toBeNull();
    expect(toSgtIso("2026-12-01T00:00:00")).toBeNull();
  });

  it.each([
    ["9999-12-31T23:00:00-08:00", "year 10000 in SGT, offset branch"],
    ["9999-12-31T16:00:00Z", "midnight 1 Jan 10000 in SGT, Z branch"],
    ["0999-12-31T23:59:59+08:00", "year 999 in SGT"],
    ["0100-01-01T00:00:00+08:00", "year 99 in UTC"],
  ])("R3.2 %s (%s) is outside years 1000-9999 in SGT and is rejected", (iso) => {
    expect(parseInstant(iso)).toBeNull();
    expect(toSgtIso(iso)).toBeNull();
  });

  it.each([
    ["1000-01-01T00:00:00+08:00", "1000-01-01T00:00:00+08:00"],
    ["9999-12-31T23:59:59+08:00", "9999-12-31T23:59:59+08:00"],
    // What toContractTime passes in when it reads 1000-01-01T00:00:00+08:00 back from the database.
    ["0999-12-31T16:00:00Z", "1000-01-01T00:00:00+08:00"],
  ])("R3.2 the boundary %s is accepted as %s", (iso, sgt) => {
    expect(toSgtIso(iso)).toBe(sgt);
  });

  it("R3.5 / CAL-5 end shown under TZ=America/New_York: 31 Dec 2026, 23:59", () => {
    expect(formatSgt("2026-12-31T23:59:59+08:00")).toBe("31 Dec 2026, 23:59");
    expect(formatSgt("2026-12-31T15:59:59Z")).toBe("31 Dec 2026, 23:59");
  });

  it("CMS-3.1 the form's SGT wall clock goes out as +08:00 and comes back as SGT", () => {
    expect(sgtInputToIso("2026-12-01T09:30")).toBe("2026-12-01T09:30:00+08:00");
    expect(isoToSgtInput("2026-12-01T01:30:00Z")).toBe("2026-12-01T09:30:00");
  });
});
