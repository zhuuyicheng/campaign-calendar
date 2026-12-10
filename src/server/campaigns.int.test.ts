import type { FastifyInstance } from "fastify";
import type pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Campaign, CampaignInput } from "../domain/campaign";
import { apiErrorSchema } from "../domain/schema";
import { buildApp } from "./app";
import { createPool } from "./database";
import { createCampaignRepository, resetSchema, type CampaignRepository } from "./repository";
import { BRIEF_EXAMPLE } from "./seed";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

let pool: pg.Pool;
let app: FastifyInstance;

beforeAll(() => {
  pool = createPool();
  app = buildApp(createCampaignRepository(pool));
});

beforeEach(async () => {
  await resetSchema(pool);
});

afterAll(async () => {
  await app.close();
  await pool.end();
});

/** A valid, non-upsized campaign; override what a test needs. */
function input(overrides: Partial<CampaignInput> = {}): CampaignInput {
  return {
    merchant_name: "Bean & Brew",
    logo_url: null,
    cashback: { type: "percent", value: 5, up_to: false },
    previous_cashback: null,
    start_at: "2026-12-01T00:00:00+08:00",
    end_at: "2026-12-31T23:59:59+08:00",
    ...overrides,
  };
}

async function post(body: unknown) {
  return app.inject({ method: "POST", url: "/api/campaigns", payload: body as object });
}

async function create(body: unknown): Promise<Campaign> {
  const response = await post(body);
  expect(response.statusCode).toBe(201);
  return response.json<Campaign>();
}

async function list(): Promise<Campaign[]> {
  const response = await app.inject({ method: "GET", url: "/api/campaigns" });
  expect(response.statusCode).toBe(200);
  return response.json<Campaign[]>();
}

/** Expects a 400 whose `fields` are exactly these. */
async function expectFields(body: unknown, fields: Record<string, string>) {
  const response = await post(body);
  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({ error: "Validation failed", fields });
}

describe("campaigns API", () => {
  it("API-2, API-1, API-3, API-4 round trip: create, read, update, delete", async () => {
    const created = await create(input());
    expect(created.id).toMatch(UUID);
    expect(created).toEqual({ id: created.id, ...input() });
    expect(await list()).toEqual([created]);

    const changed = input({
      merchant_name: "Bean & Brew Roasters",
      logo_url: "https://example.com/bean.png",
      cashback: { type: "fixed", value: 7.5, up_to: true },
      previous_cashback: { type: "fixed", value: 4, up_to: false },
      start_at: "2026-12-05T10:00:00+08:00",
    });
    const put = await app.inject({ method: "PUT", url: `/api/campaigns/${created.id}`, payload: changed });
    expect(put.statusCode).toBe(200);
    expect(put.json()).toEqual({ id: created.id, ...changed });
    expect(await list()).toEqual([{ id: created.id, ...changed }]);

    const removed = await app.inject({ method: "DELETE", url: `/api/campaigns/${created.id}` });
    expect(removed.statusCode).toBe(204);
    expect(removed.body).toBe("");
    expect(await list()).toEqual([]);
  });

  it("API-6.1 the brief's example comes back from GET identical in every field except id", async () => {
    await create(BRIEF_EXAMPLE);
    const [listed] = await list();
    expect(listed).toBeDefined();
    const { id, ...rest } = listed as Campaign;
    expect(id).toMatch(UUID);
    expect(rest).toStrictEqual(BRIEF_EXAMPLE);
  });

  it("API-1 lists every campaign by start_at, then id", async () => {
    const late = await create(input({ merchant_name: "Late", start_at: "2026-12-10T00:00:00+08:00" }));
    const tieA = await create(input({ merchant_name: "Tie A", start_at: "2026-12-02T00:00:00+08:00" }));
    // The same instant written in UTC: ordered by instant, not text.
    const tieB = await create(input({ merchant_name: "Tie B", start_at: "2026-12-01T16:00:00Z" }));
    const early = await create(input({ merchant_name: "Early", start_at: "2026-11-20T00:00:00+08:00" }));
    const ties = [tieA, tieB].sort((a, b) => (a.id < b.id ? -1 : 1));
    expect((await list()).map((c) => c.id)).toEqual([early.id, ...ties.map((c) => c.id), late.id]);
  });

  it("API-6 values are JSON numbers, times end +08:00, nulls stay null and no status is added", async () => {
    await create(input({ cashback: { type: "fixed", value: 2.5, up_to: false }, start_at: "2026-11-30T16:00:00Z" }));
    const response = await app.inject({ method: "GET", url: "/api/campaigns" });
    expect(response.body).toContain('"value":2.5');
    expect(response.body).not.toContain('"2.50"');
    const [campaign] = response.json<Campaign[]>();
    expect(campaign?.start_at).toBe("2026-12-01T00:00:00+08:00");
    expect(campaign?.logo_url).toBeNull();
    expect(campaign?.previous_cashback).toBeNull();
    expect(Object.keys(campaign ?? {}).sort()).toEqual(
      ["cashback", "end_at", "id", "logo_url", "merchant_name", "previous_cashback", "start_at"],
    );
  });

  it("R3.1 (API) times with any offset, seconds optional, are returned with +08:00", async () => {
    const created = await create(input({ start_at: "2026-11-30T16:00:00Z", end_at: "2026-12-01T09:30+08:00" }));
    expect(created.start_at).toBe("2026-12-01T00:00:00+08:00");
    expect(created.end_at).toBe("2026-12-01T09:30:00+08:00");
  });

  it("R3.1 (API) the boundary years 1000 and 9999 come back unchanged from GET", async () => {
    const boundaries = input({ start_at: "1000-01-01T00:00:00+08:00", end_at: "9999-12-31T23:59:59+08:00" });
    const created = await create(boundaries);
    expect(await list()).toEqual([{ id: created.id, ...boundaries }]);
  });

  it("A9 id and unknown fields in the body are ignored; left-out logo_url and previous_cashback are null", async () => {
    const { logo_url: _logo, previous_cashback: _previous, ...required } = input();
    const created = await create({ ...required, id: "c1", status: "live", extra: 1 });
    expect(created.id).toMatch(UUID);
    expect(created).toEqual({ id: created.id, ...input() });
  });

  it("A5 (API) the merchant name is stored trimmed", async () => {
    const created = await create(input({ merchant_name: "  Shoe Hub  " }));
    expect(created.merchant_name).toBe("Shoe Hub");
  });
});

describe("validation (API-5)", () => {
  it("API-5.1 blank name, value 0 and end before start are all named at once", async () => {
    await expectFields(
      input({
        merchant_name: " ",
        cashback: { type: "percent", value: 0, up_to: false },
        end_at: "2026-11-30T00:00:00+08:00",
      }),
      {
        merchant_name: "Required",
        "cashback.value": "Must be more than 0",
        end_at: "Must be after the start",
      },
    );
  });

  it.each([8, 5])("R2.3 (API) percent %s with previous percent 8 is not higher", async (value) => {
    await expectFields(
      input({
        cashback: { type: "percent", value, up_to: false },
        previous_cashback: { type: "percent", value: 8, up_to: false },
      }),
      { "cashback.value": "Must be higher than the previous cashback (8%)" },
    );
  });

  it("R2.5 (API) a previous cashback of another type names only previous_cashback.type", async () => {
    await expectFields(
      input({
        cashback: { type: "fixed", value: 10, up_to: false },
        previous_cashback: { type: "percent", value: 5, up_to: false },
      }),
      { "previous_cashback.type": "Must match the cashback type (fixed)" },
    );
  });

  it.each([
    ["equal to the start", "2026-12-01T00:00:00+08:00"],
    ["a day before the start", "2026-11-30T00:00:00+08:00"],
  ])("R5.2 (API) an end %s is rejected", async (_label, end_at) => {
    await expectFields(input({ end_at }), { end_at: "Must be after the start" });
  });

  it.each(["2026-12-01T00:00:00", "2026-02-30T00:00:00+08:00", "2026-12-01T24:00:00+08:00", "2026-12-01T00:00:00.5+08:00"])(
    "R3.2 (API) start %s is not a valid time with an offset",
    async (start_at) => {
      await expectFields(input({ start_at }), {
        start_at: "Use a valid date and time with an offset, e.g. 2026-12-01T00:00:00+08:00",
      });
    },
  );

  it("R3.2 (API) an end of 9999-12-31T23:00:00-08:00 (year 10000 in SGT) is a 400 and GET still works", async () => {
    // Both requests go out before any assertion, so a wrong POST still shows what GET does.
    const posted = await post(input({ end_at: "9999-12-31T23:00:00-08:00" }));
    const listed = await app.inject({ method: "GET", url: "/api/campaigns" });
    expect({
      post: { status: posted.statusCode, body: posted.json() },
      get: { status: listed.statusCode },
    }).toEqual({
      post: {
        status: 400,
        body: {
          error: "Validation failed",
          fields: { end_at: "Use a valid date and time with an offset, e.g. 2026-12-01T00:00:00+08:00" },
        },
      },
      get: { status: 200 },
    });
  });

  it("CMS-4.1 (API) value 0 and previous value -1 must be more than 0", async () => {
    await expectFields(
      input({
        cashback: { type: "percent", value: 0, up_to: false },
        previous_cashback: { type: "percent", value: -1, up_to: false },
      }),
      { "cashback.value": "Must be more than 0", "previous_cashback.value": "Must be more than 0" },
    );
  });

  it("CMS-4.2 (API) fixed 2.55 is accepted and 2.555 has too many decimals", async () => {
    await create(input({ cashback: { type: "fixed", value: 2.55, up_to: false } }));
    await expectFields(input({ cashback: { type: "fixed", value: 2.555, up_to: false } }), {
      "cashback.value": "At most 2 decimal places",
    });
  });

  it("CMS-4.3 (API) a name of only spaces and a javascript: logo are rejected", async () => {
    await expectFields(input({ merchant_name: "   ", logo_url: "javascript:alert(1)" }), {
      merchant_name: "Required",
      logo_url: "Must start with http:// or https://",
    });
  });

  it("API-3 an invalid PUT body is a 400 with fields and changes nothing", async () => {
    const created = await create(input());
    const response = await app.inject({
      method: "PUT",
      url: `/api/campaigns/${created.id}`,
      payload: input({ end_at: created.start_at }),
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Validation failed", fields: { end_at: "Must be after the start" } });
    expect(await list()).toEqual([created]);
  });
});

describe("errors (API-7)", () => {
  it.each([
    ["unknown", UNKNOWN_ID],
    ["malformed", "c1"],
  ])("API-7 an %s id is a 404 for PUT and DELETE", async (_label, id) => {
    const put = await app.inject({ method: "PUT", url: `/api/campaigns/${id}`, payload: input() });
    expect(put.statusCode).toBe(404);
    expect(put.json()).toHaveProperty("error");
    const removed = await app.inject({ method: "DELETE", url: `/api/campaigns/${id}` });
    expect(removed.statusCode).toBe(404);
    expect(removed.json()).toHaveProperty("error");
  });

  it("API-4 deleting the same campaign twice is a 404 the second time", async () => {
    const created = await create(input());
    expect((await app.inject({ method: "DELETE", url: `/api/campaigns/${created.id}` })).statusCode).toBe(204);
    expect((await app.inject({ method: "DELETE", url: `/api/campaigns/${created.id}` })).statusCode).toBe(404);
  });

  it("API-7 invalid JSON is a 400 with an error", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/campaigns",
      headers: { "content-type": "application/json" },
      payload: '{"merchant_name": ',
    });
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Invalid JSON" });
  });

  it("API-7 a body that isn't a JSON object is a 400 with an error", async () => {
    const response = await post([input()]);
    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Body must be a JSON object" });
  });

  it("API-7 an unsupported content type keeps its 415 status, in the §4 error shape", async () => {
    // Fastify parses application/json and text/plain itself (text/plain then gets the 400 above), so use a type it can't parse.
    const response = await app.inject({
      method: "POST",
      url: "/api/campaigns",
      headers: { "content-type": "application/xml" },
      payload: "<merchant_name>Shoe Hub</merchant_name>",
    });
    expect(response.statusCode).toBe(415);
    const body: unknown = response.json();
    expect(Object.keys(body as object)).toEqual(["error"]);
    expect(apiErrorSchema.safeParse(body).success).toBe(true);
  });

  it("API-7 anything unexpected is a 500 with no stack trace or cause", async () => {
    const failure = new Error("connection refused at db.internal:5432");
    const broken: CampaignRepository = {
      list: () => Promise.reject(failure),
      create: () => Promise.reject(failure),
      update: () => Promise.reject(failure),
      remove: () => Promise.reject(failure),
    };
    const brokenApp = buildApp(broken);
    try {
      const response = await brokenApp.inject({ method: "GET", url: "/api/campaigns" });
      expect(response.statusCode).toBe(500);
      expect(response.json()).toEqual({ error: "Internal server error" });
      expect(response.body).not.toContain("db.internal");
      expect(response.body).not.toContain("at ");
    } finally {
      await brokenApp.close();
    }
  });
});
