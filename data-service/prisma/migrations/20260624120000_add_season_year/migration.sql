-- AlterTable: add season_year column
ALTER TABLE "ds"."ds_competitions" ADD COLUMN IF NOT EXISTS "season_year" INTEGER NOT NULL DEFAULT 0;

-- DropIndex (old unique)
DROP INDEX IF EXISTS "ds"."ds_competitions_sport_id_external_id_key";

-- CreateIndex (new unique with season_year)
CREATE UNIQUE INDEX IF NOT EXISTS "ds_competitions_sport_id_external_id_season_year_key"
  ON "ds"."ds_competitions"("sport_id", "external_id", "season_year");
