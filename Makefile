# ============================================
# PronoApp - Makefile
# ============================================

.PHONY: help start start-local start-docker up down logs status

# ============================================
# Lancer l'app (front + back)
# ============================================

start-docker-ios: up ios ## [Docker] Backend Docker + iOS
start-docker-android: up android ## [Docker] Backend Docker + Android

start-local-ios: ## [Local] Backend local + iOS (tout sans Docker)
	@echo "Starting API locally + iOS..."
	pnpm nx serve api & API_PID=$$!; \
	sleep 5; \
	pnpm nx run mobile:run-ios; \
	wait $$API_PID

start-local-android: ## [Local] Backend local + Android (tout sans Docker)
	@echo "Starting API locally + Android..."
	pnpm nx serve api & API_PID=$$!; \
	sleep 5; \
	pnpm nx run mobile:run-android; \
	wait $$API_PID

# ============================================
# Stopper l'app
# ============================================

stop: stop-docker stop-local ## Stop TOUT (Docker + local + simulateurs)

stop-docker: ## Stop les containers Docker
	docker compose -f api/docker-compose.yml down

stop-local: ## Stop les process locaux (API, Metro) + simulateurs
	@echo "Stopping local processes..."
	-@pkill -f "nx serve api" 2>/dev/null; true
	-@pkill -f "metro" 2>/dev/null; true
	-@xcrun simctl shutdown booted 2>/dev/null; true
	-@adb emu kill 2>/dev/null; true
	@echo "Done."

# ============================================
# Backend seul
# ============================================

up: ## Start backend Docker (PG + Redis + API)
	docker compose -f api/docker-compose.yml up --build -d

down: stop-docker ## Alias de stop-docker

api: ## Start API locally (sans Docker, uses local DB)
	pnpm nx serve api

# ============================================
# Mobile seul
# ============================================

ios: ## Start iOS simulator
	pnpm nx run mobile:run-ios

android: ## Start Android emulator
	pnpm nx run mobile:run-android

# ============================================
# Logs & Status
# ============================================

logs: ## Show API container logs
	docker logs -f pronoapp-api

logs-all: ## Show all container logs
	docker compose -f api/docker-compose.yml logs -f

status: ## Show container status
	docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# ============================================
# Tools & Utils
# ============================================

tools: ## Start with pgAdmin + Redis Commander
	docker compose -f api/docker-compose.yml --profile tools up --build -d

db-reset: ## Reset Docker database
	docker exec pronoapp-api npx prisma db push --schema=./prisma/schema.prisma --force-reset --accept-data-loss

db-studio: ## Open Prisma Studio
	DATABASE_URL="postgresql://postgres:postgres@localhost:5433/pronoapp?schema=public" pnpm exec prisma studio --schema=api/prisma/schema.prisma

test-api: ## Quick API test (register + login)
	@echo "Register..." && \
	curl -s -X POST http://localhost:3000/api/auth/register \
	  -H "Content-Type: application/json" \
	  -d '{"email":"make@test.com","username":"maketest","password":"Test1234!","firstName":"Make","lastName":"Test","dateOfBirth":"1995-01-15"}' | head -c 100 && \
	echo "\n\nLogin..." && \
	curl -s -X POST http://localhost:3000/api/auth/login \
	  -H "Content-Type: application/json" \
	  -d '{"email":"make@test.com","password":"Test1234!"}' | head -c 100 && \
	echo "\n\nDone!"

clean: ## Remove all containers, volumes and images
	docker compose -f api/docker-compose.yml down -v --rmi local

# ============================================
# Help
# ============================================

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
