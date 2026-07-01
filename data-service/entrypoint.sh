#!/bin/sh
set -e

# Neon: derive direct connection URL from pooler URL for DDL (db push)
# Pooler URL contains "-pooler" in the hostname — direct URL doesn't
DIRECT_URL="${DIRECT_URL:-$(echo "$DATABASE_URL" | sed 's/-pooler\././')}"

echo "🔄 Syncing data-service database schema (direct connection)..."
DIRECT_URL="$DIRECT_URL" node_modules/.bin/prisma db push \
  --schema=./data-service/prisma/schema.prisma \
  --skip-generate \
  --accept-data-loss 2>&1 || {
  echo "⚠️  Schema sync failed, starting anyway..."
}

echo "🚀 Starting data-service..."
exec node dist/data-service/main.js
