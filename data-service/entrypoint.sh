#!/bin/sh
set -e

# data-service utilise DIRECT_URL (connexion directe Neon, sans pooler)
# Évite les problèmes de cache schéma PgBouncer lors des déploiements
echo "🔄 Syncing data-service database schema..."
node_modules/.bin/prisma db push \
  --schema=./data-service/prisma/schema.prisma \
  --skip-generate \
  --accept-data-loss 2>&1 || {
  echo "⚠️  Schema sync failed, starting anyway..."
}

echo "🚀 Starting data-service..."
exec node dist/data-service/main.js
