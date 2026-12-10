import { describe, expect, it } from "vitest";
import { getStatus } from "./status";

const window = { start_at: "2026-12-01T00:00:00+08:00", end_at: "2026-12-31T23:59:59+08:00" };
const start = Date.parse("2026-11-30T16:00:00Z");
const end = Date.parse("2026-12-31T15:59:59Z");
const at = (ms: number) => new Date(ms);

describe("getStatus (R3, R4)", () => {
  it("R3.3 start − 1 s: upcoming; start: live; end: live", () => {
    expect(getStatus(window, at(start - 1000))).toBe("upcoming");
    expect(getStatus(window, at(start))).toBe("live");
    expect(getStatus(window, at(end))).toBe("live");
  });

  it("R3.4 end + 999 ms: live (A7); end + 1 s: ended", () => {
    expect(getStatus(window, at(end + 999))).toBe("live");
    expect(getStatus(window, at(end + 1000))).toBe("ended");
  });

  it("R4.1 status is derived from now: upcoming, live, ended", () => {
    expect(getStatus(window, at(Date.parse("2026-11-15T12:00:00+08:00")))).toBe("upcoming");
    expect(getStatus(window, at(Date.parse("2026-12-15T04:00:00Z")))).toBe("live");
    expect(getStatus(window, at(Date.parse("2027-01-15T12:00:00+08:00")))).toBe("ended");
  });
});
