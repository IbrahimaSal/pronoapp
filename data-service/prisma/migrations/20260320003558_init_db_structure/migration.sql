-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "ds";

-- CreateEnum
CREATE TYPE "ds"."SportType" AS ENUM ('FOOTBALL', 'BASKETBALL', 'TENNIS');

-- CreateEnum
CREATE TYPE "ds"."FixtureStatus" AS ENUM ('SCHEDULED', 'LIVE', 'SUSPENDED', 'FINISHED', 'CANCELLED', 'POSTPONED');

-- CreateEnum
CREATE TYPE "ds"."EventType" AS ENUM ('GOAL', 'YELLOW_CARD', 'RED_CARD', 'SUBSTITUTION', 'PENALTY_GOAL', 'OWN_GOAL', 'QUARTER_END', 'SET_WON');

-- CreateTable
CREATE TABLE "ds"."ds_sports" (
    "id" UUID NOT NULL,
    "slug" "ds"."SportType" NOT NULL,
    "stale_watermark" TIMESTAMPTZ(6),

    CONSTRAINT "ds_sports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ds"."ds_competitions" (
    "id" UUID NOT NULL,
    "sport_id" UUID NOT NULL,
    "external_id" VARCHAR(50) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "country" VARCHAR(100),
    "logo_url" VARCHAR(500),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_live_tracked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ds_competitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ds"."ds_fixtures" (
    "id" UUID NOT NULL,
    "sport_id" UUID NOT NULL,
    "competition_id" UUID NOT NULL,
    "external_id" VARCHAR(50) NOT NULL,
    "home_name" VARCHAR(150) NOT NULL,
    "away_name" VARCHAR(150) NOT NULL,
    "home_logo" VARCHAR(500),
    "away_logo" VARCHAR(500),
    "scheduled_at" TIMESTAMPTZ(6) NOT NULL,
    "status" "ds"."FixtureStatus" NOT NULL DEFAULT 'SCHEDULED',
    "home_score" INTEGER,
    "away_score" INTEGER,
    "minute" INTEGER,
    "period" VARCHAR(30),
    "matchday" INTEGER,
    "round" VARCHAR(100),
    "enriched_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ds_fixtures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ds"."ds_fixture_scores" (
    "id" UUID NOT NULL,
    "fixture_id" UUID NOT NULL,
    "period" VARCHAR(30) NOT NULL,
    "home_score" INTEGER NOT NULL,
    "away_score" INTEGER NOT NULL,

    CONSTRAINT "ds_fixture_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ds"."ds_fixture_events" (
    "id" UUID NOT NULL,
    "fixture_id" UUID NOT NULL,
    "type" "ds"."EventType" NOT NULL,
    "minute" INTEGER,
    "player" VARCHAR(150),
    "team_side" VARCHAR(10),
    "detail" VARCHAR(150),
    "occurred_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ds_fixture_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ds"."ds_fixture_stats" (
    "id" UUID NOT NULL,
    "fixture_id" UUID NOT NULL,
    "key" VARCHAR(100) NOT NULL,
    "home_value" VARCHAR(50) NOT NULL,
    "away_value" VARCHAR(50) NOT NULL,

    CONSTRAINT "ds_fixture_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ds_sports_slug_key" ON "ds"."ds_sports"("slug");

-- CreateIndex
CREATE INDEX "ds_competitions_sport_id_is_active_idx" ON "ds"."ds_competitions"("sport_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "ds_competitions_sport_id_external_id_key" ON "ds"."ds_competitions"("sport_id", "external_id");

-- CreateIndex
CREATE INDEX "ds_fixtures_scheduled_at_status_idx" ON "ds"."ds_fixtures"("scheduled_at", "status");

-- CreateIndex
CREATE INDEX "ds_fixtures_status_idx" ON "ds"."ds_fixtures"("status");

-- CreateIndex
CREATE INDEX "ds_fixtures_competition_id_scheduled_at_idx" ON "ds"."ds_fixtures"("competition_id", "scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "ds_fixtures_sport_id_external_id_key" ON "ds"."ds_fixtures"("sport_id", "external_id");

-- CreateIndex
CREATE UNIQUE INDEX "ds_fixture_scores_fixture_id_period_key" ON "ds"."ds_fixture_scores"("fixture_id", "period");

-- CreateIndex
CREATE INDEX "ds_fixture_events_fixture_id_type_idx" ON "ds"."ds_fixture_events"("fixture_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "ds_fixture_stats_fixture_id_key_key" ON "ds"."ds_fixture_stats"("fixture_id", "key");

-- AddForeignKey
ALTER TABLE "ds"."ds_competitions" ADD CONSTRAINT "ds_competitions_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "ds"."ds_sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ds"."ds_fixtures" ADD CONSTRAINT "ds_fixtures_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "ds"."ds_sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ds"."ds_fixtures" ADD CONSTRAINT "ds_fixtures_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "ds"."ds_competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ds"."ds_fixture_scores" ADD CONSTRAINT "ds_fixture_scores_fixture_id_fkey" FOREIGN KEY ("fixture_id") REFERENCES "ds"."ds_fixtures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ds"."ds_fixture_events" ADD CONSTRAINT "ds_fixture_events_fixture_id_fkey" FOREIGN KEY ("fixture_id") REFERENCES "ds"."ds_fixtures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ds"."ds_fixture_stats" ADD CONSTRAINT "ds_fixture_stats_fixture_id_fkey" FOREIGN KEY ("fixture_id") REFERENCES "ds"."ds_fixtures"("id") ON DELETE CASCADE ON UPDATE CASCADE;
