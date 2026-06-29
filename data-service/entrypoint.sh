#!/bin/sh
set -e

echo "🔄 Syncing data-service database schema..."
node_modules/.bin/prisma db push --schema=./data-service/prisma/schema.prisma --skip-generate --accept-data-loss 2>&1 || {
  echo "⚠️  Schema sync failed, starting anyway..."
}

echo "🚀 Starting data-service..."
exec node dist/data-service/main.js
