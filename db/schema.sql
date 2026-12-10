-- The campaigns table from SPEC §4. `npm run db:reset` and the API tests run this whole file,
-- so it drops the table first. `--` comments mark rules the database enforces as well as the
-- domain schema; a NULL CHECK passes, so R2 bites only on upsized rows. Keep these in step
-- with src/domain/schema.ts.

DROP TABLE IF EXISTS campaigns;

CREATE TABLE campaigns (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_name  text NOT NULL CHECK (merchant_name ~ '\S'),                                 -- A5
  logo_url       text CHECK (logo_url ~ '^https?://'),                                       -- A6
  cashback_type  text NOT NULL CHECK (cashback_type IN ('percent', 'fixed')),
  cashback_value numeric NOT NULL CHECK (cashback_value > 0),                                -- A2
  cashback_up_to boolean NOT NULL,
  prev_type text, prev_value numeric CHECK (prev_value > 0), prev_up_to boolean,            -- previous_cashback
  start_at       timestamptz NOT NULL, end_at timestamptz NOT NULL,
  CONSTRAINT prev_all_or_none CHECK (num_nulls(prev_type, prev_value, prev_up_to) IN (0, 3)),
  CONSTRAINT r2_same_type CHECK (prev_type = cashback_type),                                 -- R2
  CONSTRAINT r2_higher CHECK (cashback_value > prev_value),                                  -- R2
  CONSTRAINT r5_end_after_start CHECK (end_at > start_at)                                    -- R5
);
