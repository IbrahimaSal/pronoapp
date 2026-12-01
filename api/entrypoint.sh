#!/bin/sh
set -e

# Versioned migrations only: never `db push` (it would drop ds objects owned by the data-service).
# The data-service must have migrated first (some API migrations alter ds tables).
echo "🔄 Applying database migrations..."
npx prisma migrate deploy --schema=./prisma/schema.prisma

echo "🚀 Starting application..."
exec node dist/api/main.js
