-- Migration: jsonb_fixture_details
-- Migrates match detail data from normalized tables (ds_fixture_events, ds_fixture_stats)
-- to JSONB columns on ds_fixtures, and adds lineups_json for composition data.

-- Step 1: Add JSONB columns (safe to run on existing DB)
ALTER TABLE "ds"."ds_fixtures" ADD COLUMN IF NOT EXISTS "events_json" JSONB;
ALTER TABLE "ds"."ds_fixtures" ADD COLUMN IF NOT EXISTS "stats_json" JSONB;
ALTER TABLE "ds"."ds_fixtures" ADD COLUMN IF NOT EXISTS "lineups_json" JSONB;

-- Step 2: Copy events data into events_json
UPDATE "ds"."ds_fixtures" f
SET events_json = subq.events_json
FROM (
  SELECT
    fixture_id,
    jsonb_build_object(
      'events',
      jsonb_agg(
        jsonb_build_object(
          'type',     type::text,
          'minute',   minute,
          'player',   player,
          'teamSide', team_side,
          'detail',   detail
        ) ORDER BY minute ASC NULLS LAST
      )
    ) AS events_json
  FROM "ds"."ds_fixture_events"
  GROUP BY fixture_id
) subq
WHERE f.id = subq.fixture_id;

-- Step 3: Copy stats data into stats_json
UPDATE "ds"."ds_fixtures" f
SET stats_json = subq.stats_json
FROM (
  SELECT
    fixture_id,
    jsonb_build_object(
      'stats',
      jsonb_agg(
        jsonb_build_object(
          'key',       key,
          'homeValue', home_value,
          'awayValue', away_value
        )
      )
    ) AS stats_json
  FROM "ds"."ds_fixture_stats"
  GROUP BY fixture_id
) subq
WHERE f.id = subq.fixture_id;

-- Step 4: Drop old normalized tables (data preserved in JSONB above)
DROP TABLE IF EXISTS "ds"."ds_fixture_events";
DROP TABLE IF EXISTS "ds"."ds_fixture_stats";

-- Step 5: Drop EventType enum (no longer referenced by any table)
DROP TYPE IF EXISTS "ds"."EventType";
