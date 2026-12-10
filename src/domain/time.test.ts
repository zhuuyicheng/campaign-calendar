import { describe, expect, it } from "vitest";
import { formatSgt, isoToSgtInput, parseInstant, sgtInputToIso, toSgtIso } from "./time";

describe("SGT time (R3, CAL-5, CMS-3)", () => {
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

  it("R3.5 / CAL-5 end shown under TZ=America/New_York: 31 Dec 2026, 23:59", () => {
    expect(formatSgt("2026-12-31T23:59:59+08:00")).toBe("31 Dec 2026, 23:59");
    expect(formatSgt("2026-12-31T15:59:59Z")).toBe("31 Dec 2026, 23:59");
  });

  it("CMS-3.1 the form's SGT wall clock goes out as +08:00 and comes back as SGT", () => {
    expect(sgtInputToIso("2026-12-01T09:30")).toBe("2026-12-01T09:30:00+08:00");
    expect(isoToSgtInput("2026-12-01T01:30:00Z")).toBe("2026-12-01T09:30:00");
  });
});
