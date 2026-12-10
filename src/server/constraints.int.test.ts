import type pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createPool } from "./database";
import { resetSchema } from "./repository";

// The table's CHECK constraints hold even for rows that never pass through the API.
// These tests write raw SQL on purpose: they bypass the repository and the domain schema.

let pool: pg.Pool;

beforeAll(() => {
  pool = createPool();
});

beforeEach(async () => {
  await resetSchema(pool);
});

afterAll(async () => {
  await pool.end();
});

/** A valid upsized row: percent 12 up to, previously percent 8 up to. */
const VALID = {
  merchant_name: "Shoe Hub",
  logo_url: "https://example.com/logo.png",
  cashback_type: "percent",
  cashback_value: "12",
  cashback_up_to: true,
  prev_type: "percent" as string | null,
  prev_value: "8" as string | null,
  prev_up_to: true as boolean | null,
  start_at: "2026-12-01T00:00:00+08:00",
  end_at: "2026-12-31T23:59:59+08:00",
};

function insertRaw(overrides: Partial<Record<keyof typeof VALID, unknown>> = {}) {
  const row = { ...VALID, ...overrides };
  return pool.query(
    `INSERT INTO campaigns (merchant_name, logo_url, cashback_type, cashback_value, cashback_up_to,
       prev_type, prev_value, prev_up_to, start_at, end_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      row.merchant_name, row.logo_url, row.cashback_type, row.cashback_value, row.cashback_up_to,
      row.prev_type, row.prev_value, row.prev_up_to, row.start_at, row.end_at,
    ],
  );
}

describe("database constraints", () => {
  it("accepts a valid upsized row and a valid row that isn't upsized", async () => {
    await insertRaw();
    await insertRaw({ prev_type: null, prev_value: null, prev_up_to: null });
    const { rows } = await pool.query<{ count: string }>("SELECT count(*) FROM campaigns");
    expect(rows[0]?.count).toBe("2");
  });

  it("R2.6 a previous cashback of another type is rejected by r2_same_type", async () => {
    await expect(insertRaw({ cashback_type: "fixed", prev_type: "percent" })).rejects.toMatchObject({
      constraint: "r2_same_type",
    });
  });

  it.each([["8"], ["5"]])("R2.6 a value of %s, not higher than the previous 8, is rejected by r2_higher", async (value) => {
    await expect(insertRaw({ cashback_value: value })).rejects.toMatchObject({ constraint: "r2_higher" });
  });

  it.each([
    ["equal to the start", "2026-12-01T00:00:00+08:00"],
    ["before the start", "2026-11-30T23:59:59+08:00"],
  ])("R5.3 an end %s is rejected by r5_end_after_start", async (_label, end_at) => {
    await expect(insertRaw({ end_at })).rejects.toMatchObject({ constraint: "r5_end_after_start" });
  });

  it.each([
    ["cashback_value 0", { cashback_value: "0" }, "campaigns_cashback_value_check"],
    ["prev_value 0", { prev_value: "0", cashback_value: "1" }, "campaigns_prev_value_check"],
  ])("A2 %s is rejected", async (_label, overrides, constraint) => {
    await expect(insertRaw(overrides)).rejects.toMatchObject({ constraint });
  });

  it("A5 a merchant name of only spaces is rejected", async () => {
    await expect(insertRaw({ merchant_name: "  \t " })).rejects.toMatchObject({
      constraint: "campaigns_merchant_name_check",
    });
  });

  it("A6 a javascript: logo URL is rejected", async () => {
    await expect(insertRaw({ logo_url: "javascript:alert(1)" })).rejects.toMatchObject({
      constraint: "campaigns_logo_url_check",
    });
  });

  it("a previous cashback with only some of its columns set is rejected by prev_all_or_none", async () => {
    await expect(insertRaw({ prev_up_to: null })).rejects.toMatchObject({ constraint: "prev_all_or_none" });
  });

  it("a cashback type other than percent or fixed is rejected", async () => {
    await expect(insertRaw({ cashback_type: "points", prev_type: "points" })).rejects.toMatchObject({
      constraint: "campaigns_cashback_type_check",
    });
  });
});
