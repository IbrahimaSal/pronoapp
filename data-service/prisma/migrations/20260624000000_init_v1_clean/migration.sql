-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "ds";

-- CreateEnum
CREATE TYPE "ds"."SportType" AS ENUM ('FOOTBALL');

-- CreateEnum
CREATE TYPE "ds"."SyncType" AS ENUM ('FIRST_SEED', 'UPDATE_SEED', 'BOOTSTRAP_CALENDAR');

-- CreateEnum
CREATE TYPE "ds"."FixtureStatus" AS ENUM ('SCHEDULED', 'LIVE', 'SUSPENDED', 'FINISHED', 'CANCELLED', 'POSTPONED');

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
    "season_start" TIMESTAMPTZ(6),
    "season_end" TIMESTAMPTZ(6),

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
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ds_fixtures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ds"."ds_sync_logs" (
    "id" UUID NOT NULL,
    "type" "ds"."SyncType" NOT NULL,
    "sport" VARCHAR(20),
    "competition_id" UUID,
    "from_date" TIMESTAMPTZ(6),
    "to_date" TIMESTAMPTZ(6),
    "executed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "competitions" INTEGER NOT NULL DEFAULT 0,
    "fixtures" INTEGER NOT NULL DEFAULT 0,
    "details" JSONB,

    CONSTRAINT "ds_sync_logs_pkey" PRIMARY KEY ("id")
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
CREATE INDEX "ds_sync_logs_sport_type_executed_at_idx" ON "ds"."ds_sync_logs"("sport", "type", "executed_at" DESC);

-- AddForeignKey
ALTER TABLE "ds"."ds_competitions" ADD CONSTRAINT "ds_competitions_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "ds"."ds_sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ds"."ds_fixtures" ADD CONSTRAINT "ds_fixtures_sport_id_fkey" FOREIGN KEY ("sport_id") REFERENCES "ds"."ds_sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ds"."ds_fixtures" ADD CONSTRAINT "ds_fixtures_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "ds"."ds_competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ds"."ds_sync_logs" ADD CONSTRAINT "ds_sync_logs_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "ds"."ds_competitions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
