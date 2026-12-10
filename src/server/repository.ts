import { readFileSync } from "node:fs";
import type pg from "pg";
import type { Campaign, CampaignInput, Cashback, CashbackType } from "../domain/campaign";
import { toSgtIso } from "../domain/time";

/**
 * The only module with SQL (besides db/schema.sql). It stores campaigns and maps rows to the
 * contract shape (API-6): numeric columns become numbers, timestamps become ISO strings with +08:00.
 * Input is already validated by the domain schema; the table's CHECKs are the second line of defence.
 */
export interface CampaignRepository {
  /** API-1: by start_at, then id. */
  list(): Promise<Campaign[]>;
  create(input: CampaignInput): Promise<Campaign>;
  /** null when no campaign has this id (unknown or malformed, API-7). */
  update(id: string, input: CampaignInput): Promise<Campaign | null>;
  /** false when no campaign has this id (unknown or malformed, API-7). */
  remove(id: string): Promise<boolean>;
}

interface CampaignRow {
  id: string;
  merchant_name: string;
  logo_url: string | null;
  cashback_type: CashbackType;
  cashback_value: string;
  cashback_up_to: boolean;
  prev_type: CashbackType | null;
  prev_value: string | null;
  prev_up_to: boolean | null;
  start_at: Date;
  end_at: Date;
}

const SCHEMA_SQL = readFileSync(new URL("../../db/schema.sql", import.meta.url), "utf8");

const COLUMNS = `id, merchant_name, logo_url, cashback_type, cashback_value, cashback_up_to,
  prev_type, prev_value, prev_up_to, start_at, end_at`;

/** Ids are uuids (A9): anything else can't exist, and Postgres would reject it with an error. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Drops and recreates the campaigns table from db/schema.sql. */
export async function resetSchema(pool: pg.Pool): Promise<void> {
  await pool.query(SCHEMA_SQL);
}

/** A timestamptz as the contract's ISO time with +08:00 (A4). Stored times are whole seconds. */
function toContractTime(date: Date): string {
  const wholeSeconds = new Date(Math.floor(date.getTime() / 1000) * 1000).toISOString().replace(".000Z", "Z");
  const iso = toSgtIso(wholeSeconds);
  if (iso === null) throw new Error(`Unexpected timestamp from the database: ${date.toISOString()}`);
  return iso;
}

function toCampaign(row: CampaignRow): Campaign {
  const previous: Cashback | null =
    row.prev_type === null || row.prev_value === null || row.prev_up_to === null
      ? null
      : { type: row.prev_type, value: Number(row.prev_value), up_to: row.prev_up_to };
  return {
    id: row.id,
    merchant_name: row.merchant_name,
    logo_url: row.logo_url,
    cashback: { type: row.cashback_type, value: Number(row.cashback_value), up_to: row.cashback_up_to },
    previous_cashback: previous,
    start_at: toContractTime(row.start_at),
    end_at: toContractTime(row.end_at),
  };
}

/** The input as query parameters $1–$10. Times keep their offset, so Postgres reads the right instant. */
function toParams(input: CampaignInput): unknown[] {
  const previous = input.previous_cashback;
  return [
    input.merchant_name,
    input.logo_url,
    input.cashback.type,
    input.cashback.value,
    input.cashback.up_to,
    previous?.type ?? null,
    previous?.value ?? null,
    previous?.up_to ?? null,
    input.start_at,
    input.end_at,
  ];
}

export function createCampaignRepository(pool: pg.Pool): CampaignRepository {
  return {
    async list() {
      const result = await pool.query<CampaignRow>(`SELECT ${COLUMNS} FROM campaigns ORDER BY start_at, id`);
      return result.rows.map(toCampaign);
    },

    async create(input) {
      const result = await pool.query<CampaignRow>(
        `INSERT INTO campaigns (merchant_name, logo_url, cashback_type, cashback_value, cashback_up_to,
           prev_type, prev_value, prev_up_to, start_at, end_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING ${COLUMNS}`,
        toParams(input),
      );
      const row = result.rows[0];
      if (row === undefined) throw new Error("INSERT returned no row");
      return toCampaign(row);
    },

    async update(id, input) {
      if (!UUID.test(id)) return null;
      const result = await pool.query<CampaignRow>(
        `UPDATE campaigns SET merchant_name = $1, logo_url = $2, cashback_type = $3, cashback_value = $4,
           cashback_up_to = $5, prev_type = $6, prev_value = $7, prev_up_to = $8, start_at = $9, end_at = $10
         WHERE id = $11
         RETURNING ${COLUMNS}`,
        [...toParams(input), id],
      );
      const row = result.rows[0];
      return row === undefined ? null : toCampaign(row);
    },

    async remove(id) {
      if (!UUID.test(id)) return false;
      const result = await pool.query("DELETE FROM campaigns WHERE id = $1", [id]);
      return result.rowCount === 1;
    },
  };
}
