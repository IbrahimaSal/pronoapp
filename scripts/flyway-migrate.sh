#!/bin/sh
# Applique les migrations Flyway schema public.
# Gere automatiquement le cas "schema existant sans flyway_schema_history".

FLYWAY_DIR="$(dirname "$0")/../api/database"

if ! command -v flyway >/dev/null 2>&1; then
  echo "WARN: flyway non installe. Installez-le avec: brew install flyway"
  echo "      Puis relancez: make db-init"
  exit 0
fi

INFO_OUTPUT=$(cd "$FLYWAY_DIR" && flyway info 2>&1)

if echo "$INFO_OUTPUT" | grep -q "does not exist yet"; then
  echo "Pas d'historique Flyway — baseline V1.0.0 (tables deja presentes)..."
  cd "$FLYWAY_DIR" && flyway baseline -baselineVersion=0 -baselineDescription="Empty baseline"
  echo "Baseline OK. Application des nouvelles migrations..."
  cd "$FLYWAY_DIR" && flyway migrate
else
  PENDING=$(echo "$INFO_OUTPUT" | grep -c "Pending" || true)
  if [ "$PENDING" -gt 0 ]; then
    echo "$PENDING migration(s) en attente, application..."
    cd "$FLYWAY_DIR" && flyway migrate
  else
    echo "Flyway: toutes les migrations deja appliquees, skip."
  fi
fi
