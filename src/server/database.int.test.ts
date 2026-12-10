import pg from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createPool } from "./database";

// Not a SPEC requirement: the API must survive Postgres dropping an idle pooled connection
// (a database restart, an idle timeout, pg_terminate_backend). Found by the code-reviewer.

let pool: pg.Pool;

beforeAll(() => {
  pool = createPool();
});

afterAll(async () => {
  vi.restoreAllMocks();
  await pool.end();
});

describe("connection pool", () => {
  it("logs a dropped idle connection and the next query still works", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    // Leave one client idle in the pool and note its backend pid.
    const client = await pool.connect();
    const { rows } = await client.query<{ pid: number }>("SELECT pg_backend_pid() AS pid");
    client.release();
    expect(pool.idleCount).toBe(1);

    // Kill that backend from a separate, unpooled connection.
    const killer = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await killer.connect();
    await killer.query("SELECT pg_terminate_backend($1)", [rows[0]?.pid]);
    await killer.end();

    // The pool notices the dead client and drops it.
    await vi.waitFor(() => expect(pool.idleCount).toBe(0));
    expect(logged).toHaveBeenCalled();

    const next = await pool.query<{ ok: number }>("SELECT 1 AS ok");
    expect(next.rows[0]?.ok).toBe(1);
  });
});
