#!/bin/sh
set -e

echo "🔄 Syncing database schema..."
npx prisma db push --schema=./prisma/schema.prisma --skip-generate --accept-data-loss 2>&1 || {
  echo "⚠️  Database sync failed, starting app anyway..."
}

echo "🚀 Starting application..."
exec node dist/api/main.js
