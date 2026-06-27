#!/bin/sh
set -e

echo "Starting data-service..."
exec node dist/data-service/main.js
