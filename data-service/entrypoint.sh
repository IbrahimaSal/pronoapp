#!/bin/sh
set -e

# Neon: derive direct connection URL from pooler URL for DDL
DIRECT_URL="${DIRECT_URL:-$(echo "$DATABASE_URL" | sed 's/-pooler\././')}"

echo "🔄 Syncing data-service database schema (direct connection)..."
DIRECT_URL="$DIRECT_URL" node_modules/.bin/prisma db push \
  --schema=./data-service/prisma/schema.prisma \
  --skip-generate \
  --accept-data-loss 2>&1 || {
  echo "⚠️  Schema sync failed, starting anyway..."
}

# Garantie : colonnes critiques qui disparaissent sous Neon pooler
# ALTER TABLE IF NOT EXISTS est idempotent — sans danger si déjà présent
echo "🔧 Ensuring critical columns exist..."
node_modules/.bin/prisma db execute \
  --schema=./data-service/prisma/schema.prisma \
  --stdin <<'SQL' 2>&1 || echo "⚠️  Column patch failed (non-blocking)"
ALTER TABLE ds.ds_sports ADD COLUMN IF NOT EXISTS stale_watermark TIMESTAMPTZ;
SQL

echo "🚀 Starting data-service..."
exec node dist/data-service/main.js
