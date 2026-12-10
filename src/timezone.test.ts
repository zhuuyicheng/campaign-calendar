import { describe, expect, it } from "vitest";

// Guard: every test script sets TZ=America/New_York so that code relying on the
// machine's local time fails (root CLAUDE.md, SPEC §5). If this fails, fix the script, not the test.
describe("timezone guard", () => {
  it("runs under America/New_York", () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("America/New_York");
  });

  it("applies the New York offset to dates (UTC-5 in December)", () => {
    expect(new Date("2026-12-01T00:00:00Z").getTimezoneOffset()).toBe(300);
  });
});
