# ============================================
# PronoApp - Makefile
# ============================================

.PHONY: help \
        backend start-backend-local \
        live-ios live-android live-local-ios live-local-android \
        redis-local stop-redis-local infra-up \
        stop stop-live stop-docker stop-local stop-backend-local restart-backend-local \
        api data-service ios android up down \
        logs logs-all status tools db-init db-seed db-update-seed db-push db-push-ds db-reset db-studio \
        test-api test-live redis-stream redis-cache \
        mock-kick-off mock-score mock-finish clean

# ============================================
# 🚀  COMMANDES PRINCIPALES
# ============================================

## APIs seules (sans mobile) ─────────────────

start-backend-local: redis-local ## APIs locales : Redis local + API + data-service (no Docker)
	@echo "Starting API + data-service (local Redis)..."
	pnpm nx serve api & \
	pnpm nx serve data-service & \
	wait

backend: infra-up ## APIs Docker : Redis+PG Docker + API + data-service (no mobile)
	@echo "Starting API + data-service (Docker infra)..."
	pnpm nx serve api & \
	pnpm nx serve data-service & \
	wait

## Stack complète (APIs + mobile) ────────────

live-local-ios: redis-local ## Tout local : Redis + API + data-service + iOS (no Docker)
	@echo "Starting API + data-service + iOS (local Redis)..."
	pnpm nx serve api & API_PID=$$!; \
	echo "Waiting for API on :3000..."; \
	until curl -s http://localhost:3000/api/auth/me > /dev/null 2>&1; do sleep 2; done; \
	echo "✅ API ready"; \
	pnpm nx serve data-service & DS_PID=$$!; \
	sleep 5; \
	pnpm nx run mobile:run-ios; \
	kill $$API_PID $$DS_PID 2>/dev/null; true

live-local-android: redis-local ## Tout local : Redis + API + data-service + Android (no Docker)
	@echo "Starting API + data-service + Android (local Redis)..."
	pnpm nx serve api & API_PID=$$!; \
	echo "Waiting for API on :3000..."; \
	until curl -s http://localhost:3000/api/auth/me > /dev/null 2>&1; do sleep 2; done; \
	echo "✅ API ready"; \
	pnpm nx serve data-service & DS_PID=$$!; \
	sleep 5; \
	pnpm nx run mobile:run-android; \
	kill $$API_PID $$DS_PID 2>/dev/null; true

live-ios: infra-up ## Tout Docker-infra : Redis+PG Docker + API + data-service + iOS
	@echo "Starting API + data-service + iOS (Docker infra)..."
	pnpm nx serve api & API_PID=$$!; \
	echo "Waiting for API on :3000..."; \
	until curl -s http://localhost:3000/api/auth/me > /dev/null 2>&1; do sleep 2; done; \
	echo "✅ API ready"; \
	pnpm nx serve data-service & DS_PID=$$!; \
	sleep 5; \
	pnpm nx run mobile:run-ios; \
	kill $$API_PID $$DS_PID 2>/dev/null; true

live-android: infra-up ## Tout Docker-infra : Redis+PG Docker + API + data-service + Android
	@echo "Starting API + data-service + Android (Docker infra)..."
	pnpm nx serve api & API_PID=$$!; \
	echo "Waiting for API on :3000..."; \
	until curl -s http://localhost:3000/api/auth/me > /dev/null 2>&1; do sleep 2; done; \
	echo "✅ API ready"; \
	pnpm nx serve data-service & DS_PID=$$!; \
	sleep 5; \
	pnpm nx run mobile:run-android; \
	kill $$API_PID $$DS_PID 2>/dev/null; true

# ============================================
# 🔧  SERVICES INDIVIDUELS
# ============================================

redis-local: ## Start Redis localement (brew install redis)
	@redis-cli ping 2>/dev/null | grep -q PONG && echo "✅  Redis already running" || \
	  (redis-server --daemonize yes --logfile /tmp/redis-pronoapp.log && echo "✅  Redis started on :6379")

stop-redis-local: ## Stop le Redis local
	-@redis-cli shutdown 2>/dev/null; true
	@echo "Redis stopped"

infra-up: ## Start infra Docker seulement (Redis + Postgres, sans conteneur API)
	docker compose -f api/docker-compose.yml up -d postgres redis
	@echo "Waiting for infra..."
	@sleep 3
	@echo "✅  Redis :6379 | Postgres :5433"

up: ## Start backend complet Docker (PG + Redis + API conteneurisée)
	docker compose -f api/docker-compose.yml up --build -d

api: redis-local ## Start API seule avec Redis local
	pnpm nx serve api

api-docker: infra-up ## Start API seule avec Redis+PG Docker
	pnpm nx serve api

data-service: redis-local ## Start data-service seul avec Redis local (port 3001)
	pnpm nx serve data-service

data-service-docker: infra-up ## Start data-service seul avec Redis+PG Docker (port 3001)
	pnpm nx serve data-service

ios: ## Start iOS simulator seul
	pnpm nx run mobile:run-ios

android: ## Start Android emulator seul
	pnpm nx run mobile:run-android

# ============================================
# 🛑  STOP
# ============================================

stop: stop-docker stop-local ## Stop TOUT (Docker + processus locaux + simulateurs)

stop-docker: ## Stop les containers Docker
	docker compose -f api/docker-compose.yml down

stop-local: ## Stop processus locaux (API, data-service, Metro) + simulateurs
	@echo "Stopping local processes..."
	-@pkill -f "nx serve api" 2>/dev/null; true
	-@pkill -f "nx serve data-service" 2>/dev/null; true
	-@pkill -f "metro" 2>/dev/null; true
	-@xcrun simctl shutdown booted 2>/dev/null; true
	-@adb emu kill 2>/dev/null; true
	@echo "Done."

stop-backend-local: ## Stop API (3000) + data-service (3001) locaux, sans toucher à Metro ni à l'émulateur
	@echo "Stopping API + data-service..."
	-@pkill -f "nx serve api" 2>/dev/null; true
	-@pkill -f "nx serve data-service" 2>/dev/null; true
	-@lsof -tiTCP:3000 -sTCP:LISTEN | xargs kill 2>/dev/null; true
	-@lsof -tiTCP:3001 -sTCP:LISTEN | xargs kill 2>/dev/null; true
	@sleep 1
	@lsof -nP -iTCP:3000 -iTCP:3001 -sTCP:LISTEN >/dev/null 2>&1 && echo "Ports 3000/3001 encore occupés" || echo "Done: ports 3000 et 3001 libres."

restart-backend-local: ## Stop puis relance API + data-service locaux (Redis local inclus)
	@$(MAKE) stop-backend-local
	@$(MAKE) start-backend-local

stop-live: stop-local ## Alias de stop-local

down: stop-docker ## Alias de stop-docker

# ============================================
# 🗄️  BASE DE DONNÉES & OUTILS
# ============================================

db-init: ## Init DB Neon : migrate ds (Prisma) + public (Flyway auto-skip si deja applique) + generate
	@echo "=== [1/3] Prisma migrate schema ds ==="
	pnpm data-service:prisma:migrate
	@echo "=== [2/3] Flyway migrate schema public ==="
	@sh scripts/flyway-migrate.sh
	@echo "=== [3/3] Generate Prisma clients ==="
	pnpm prisma:generate
	pnpm data-service:prisma:generate
	@echo "=== DB init terminee ===" 

db-seed: ## First Seed t=0 : ds_sports + ds_competitions + ds_fixtures (ARGS=--clean pour vider)
	pnpm data-service:seed $(ARGS)

db-update-seed: ## Update Seed manuel : fenetre glissante (ARGS="--past=7 --future=30")
	pnpm data-service:update-seed $(ARGS)

db-purge-season: ## Supprime les fixtures dont scheduled_at > competition.season_end
	pnpm data-service:purge-season

db-push-ds: ## Prisma db push schema ds (data-service) vers Neon
	pnpm exec prisma db push --schema=data-service/prisma/schema.prisma

db-push: ## Prisma db push schema public (api) vers Neon
	pnpm exec prisma db push --schema=api/prisma/schema.prisma

db-reset: ## Reset la DB Docker
	docker exec pronoapp-api npx prisma db push --schema=./prisma/schema.prisma --force-reset --accept-data-loss

db-studio: ## Ouvre Prisma Studio
	DATABASE_URL="postgresql://postgres:postgres@localhost:5433/pronoapp?schema=public" pnpm exec prisma studio --schema=api/prisma/schema.prisma

tools: ## Start avec pgAdmin + Redis Commander (Docker)
	docker compose -f api/docker-compose.yml --profile tools up --build -d

clean: ## Supprime containers, volumes et images Docker
	docker compose -f api/docker-compose.yml down -v --rmi local

# ============================================
# 📋  LOGS & STATUS
# ============================================

logs: ## Logs de l'API Docker
	docker logs -f pronoapp-api

logs-all: ## Logs de tous les containers Docker
	docker compose -f api/docker-compose.yml logs -f

status: ## Status des containers Docker
	docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# ============================================
# 🧪  TESTS
# ============================================

sync-status: ## État du cache DB + budget API restant par sport
	@curl -s http://localhost:3000/api/admin/sync/status | jq '.'

sync-all: ## Charge la saison complète pour les 4 sports (1 fois/saison)
	@curl -s -X POST http://localhost:3000/api/admin/sync/teams | jq '.message' && \
	curl -s -X POST http://localhost:3000/api/admin/sync/fixtures | jq '.'

sync-results: ## Sync résultats du jour uniquement (4 req total)
	@curl -s -X POST http://localhost:3000/api/admin/sync/results | jq '.'

sync-next: ## Charge les prochains matchs jusqu'à la fin de saison — foot 13req, basket 1req, tennis 1req, rugby 30req
	@curl -s -X POST http://localhost:3000/api/admin/sync/upcoming | jq '.'

sync-recent: ## Sync les 30 derniers jours basket (AllSports, 1req) + rugby (30req API-Sports)
	@curl -s -X POST "http://localhost:3000/api/admin/sync/recent?days=30" | jq '.'

test-ds: ## Tests unitaires + intégration data-service (DB locale requise)
	pnpm nx test data-service --no-coverage --runInBand

test-ds-unit: ## Tests unitaires data-service uniquement (sans DB)
	pnpm nx test data-service --testPathPattern="\.spec\.ts" --no-coverage

test-api: ## Test rapide auth (register + login)
	@echo "Register..." && \
	curl -s -X POST http://localhost:3000/api/auth/register \
	  -H "Content-Type: application/json" \
	  -d '{"email":"make@test.com","username":"maketest","password":"Test1234!","firstName":"Make","lastName":"Test","dateOfBirth":"1995-01-15"}' | head -c 100 && \
	echo "\n\nLogin..." && \
	curl -s -X POST http://localhost:3000/api/auth/login \
	  -H "Content-Type: application/json" \
	  -d '{"email":"make@test.com","password":"Test1234!"}' | head -c 100 && \
	echo "\n\nDone!"

test-live: ## GET /api/events/live (nécessite jq)
	@curl -s http://localhost:3000/api/events/live | jq '.'

redis-stream: ## Affiche les 10 derniers events du stream match.events
	@redis-cli XRANGE match.events - + COUNT 10

redis-cache: ## Liste les clés live:* dans Redis
	@redis-cli KEYS "live:*"

# Usage: make mock-kick-off EXT=my-external-id
mock-kick-off: ## Injecte match.kicked_off dans le stream (EXT=external-id)
	redis-cli XADD match.events '*' type match.kicked_off externalId $(or $(EXT),test-match-001)
	@echo "✅  match.kicked_off  externalId=$(or $(EXT),test-match-001)"

mock-score: ## Injecte score.updated dans le stream (EXT= HS= AS= MIN= PER=)
	redis-cli XADD match.events '*' \
	  type score.updated \
	  externalId $(or $(EXT),test-match-001) \
	  homeScore $(or $(HS),1) \
	  awayScore $(or $(AS),0) \
	  minute $(or $(MIN),45) \
	  period $(or $(PER),1H)
	@echo "✅  score.updated  $(or $(EXT),test-match-001)  $(or $(HS),1)-$(or $(AS),0)  min=$(or $(MIN),45)"

mock-finish: ## Injecte match.finished dans le stream (EXT=external-id)
	redis-cli XADD match.events '*' type match.finished externalId $(or $(EXT),test-match-001)
	@echo "✅  match.finished  externalId=$(or $(EXT),test-match-001)"

# ============================================
# ❓  HELP
# ============================================

help: ## Affiche cette aide
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-22s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
