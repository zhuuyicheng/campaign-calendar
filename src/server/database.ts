import pg from "pg";

/**
 * A connection pool for DATABASE_URL. There is no fallback: a missing URL is a setup error.
 * When Postgres drops an idle connection (restart, timeout, pg_terminate_backend) the pool
 * emits `error` after discarding that client; without a listener Node would exit the process.
 * We log it, and the next query opens a fresh connection.
 */
export function createPool(): pg.Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const pool = new pg.Pool({ connectionString });
  pool.on("error", (err) => {
    console.error("Idle database connection dropped; the pool will reconnect:", err.message);
  });
  return pool;
}
