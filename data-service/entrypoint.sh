#!/bin/sh
set -e

# data-service utilise DIRECT_URL (connexion directe Neon, sans pooler)
# Évite les problèmes de cache schéma PgBouncer lors des déploiements
# Versioned migrations only: never `db push --accept-data-loss`.
echo "🔄 Applying data-service migrations..."
node_modules/.bin/prisma migrate deploy --schema=./data-service/prisma/schema.prisma

echo "🚀 Starting data-service..."
exec node dist/data-service/main.js
