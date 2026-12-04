#!/bin/bash
# Pulls the images from ECR and (re)starts the stack. Run on the instance from /opt/matchflair.
# Usage: ./update.sh [api_tag] [data_service_tag] [web_tag]
#        (tags default to API_TAG / DATA_SERVICE_TAG / WEB_TAG, then "latest")
set -euo pipefail
cd "$(dirname "$0")"

REGION="${AWS_REGION:-eu-west-3}"
# Read the single value instead of sourcing .env: its URLs contain "&".
ECR_REGISTRY=$(grep -E '^ECR_REGISTRY=' .env | head -1 | cut -d= -f2-)

aws ecr get-login-password --region "$REGION" | docker login --username AWS --password-stdin "$ECR_REGISTRY"

export API_TAG="${1:-${API_TAG:-latest}}"
export DATA_SERVICE_TAG="${2:-${DATA_SERVICE_TAG:-latest}}"
export WEB_TAG="${3:-${WEB_TAG:-latest}}"

docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --remove-orphans
docker image prune -f
docker compose -f docker-compose.prod.yml ps
