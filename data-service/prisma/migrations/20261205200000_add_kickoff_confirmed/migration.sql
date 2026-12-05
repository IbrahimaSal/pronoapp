-- US-113 : faux tant que le fournisseur publie une date provisoire. Les matchs à J+45 sont resynchronisés au
-- démarrage du data-service ; au-delà, les dates sont provisoires.
ALTER TABLE "ds"."ds_fixtures"
  ADD COLUMN IF NOT EXISTS "kickoff_confirmed" BOOLEAN NOT NULL DEFAULT false;
