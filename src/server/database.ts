import pg from "pg";

/** A connection pool for DATABASE_URL. There is no fallback: a missing URL is a setup error. */
export function createPool(): pg.Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  return new pg.Pool({ connectionString });
}
