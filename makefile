# ============================================
# Makefile - PronoApp Monorepo
# ============================================

# Couleurs pour les messages
GREEN  := \033[0;32m
BLUE   := \033[0;34m
YELLOW := \033[0;33m
RED    := \033[0;31m
NC     := \033[0m # No Color

# Variables
API_DIR := api
MOBILE_DIR := mobile
DB_DIR := $(API_DIR)/database

# Mode de base de données (docker ou local)
# Détection automatique : si Docker est disponible et tourne, on l'utilise
USE_DOCKER := $(shell docker info > /dev/null 2>&1 && echo "yes" || echo "no")

.DEFAULT_GOAL := help

# ============================================
# AIDE
# ============================================

.PHONY: help
help: ## Afficher l'aide
	@echo ""
	@echo "$(BLUE)═══════════════════════════════════════════════════════════$(NC)"
	@echo "$(BLUE)   🚀 PronoApp - Commandes disponibles$(NC)"
	@echo "$(BLUE)═══════════════════════════════════════════════════════════$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-25s$(NC) %s\n", $$1, $$2}'
	@echo ""

# ============================================
# INSTALLATION & SETUP
# ============================================

.PHONY: install
install: ## Installer toutes les dépendances
	@echo "$(BLUE)📦 Installation des dépendances...$(NC)"
	pnpm install
	@echo "$(GREEN)✅ Dépendances installées !$(NC)"

.PHONY: setup
setup: install docker-up db-setup ## Setup complet du projet (tout-en-un)
	@echo ""
	@echo "$(GREEN)═══════════════════════════════════════════════════════════$(NC)"
	@echo "$(GREEN)✅ Setup complet terminé !$(NC)"
	@echo "$(GREEN)═══════════════════════════════════════════════════════════$(NC)"
	@echo ""
	@echo "$(YELLOW)Prochaines étapes :$(NC)"
	@echo "  1. Vérifier la DB : $(BLUE)make db-info$(NC)"
	@echo "  2. Voir les données : $(BLUE)make prisma-studio$(NC)"
	@echo "  3. Démarrer l'API : $(BLUE)make api-dev$(NC)"
	@echo "  4. Démarrer le mobile : $(BLUE)make mobile-ios$(NC) ou $(BLUE)make mobile-android$(NC)"
	@echo ""

.PHONY: setup-no-docker
setup-no-docker: install db-setup ## Setup sans Docker (PostgreSQL local requis)
	@echo ""
	@echo "$(GREEN)✅ Setup terminé (PostgreSQL local utilisé)$(NC)"
	@echo ""

# ============================================
# DOCKER
# ============================================

.PHONY: check-docker
check-docker: ## Vérifier si Docker est démarré
	@if ! docker info > /dev/null 2>&1; then \
		echo "$(RED)❌ Docker n'est pas démarré !$(NC)"; \
		echo "$(YELLOW)Solutions :$(NC)"; \
		echo "  1. Ouvrir Docker Desktop : $(BLUE)open -a Docker$(NC)"; \
		echo "  2. Ou installer PostgreSQL localement : $(BLUE)brew install postgresql@16$(NC)"; \
		exit 1; \
	fi

.PHONY: docker-up
docker-up: check-docker ## Démarrer PostgreSQL et Redis
	@echo "$(BLUE)🐳 Démarrage de Docker...$(NC)"
	cd $(API_DIR) && docker-compose up -d
	@echo "$(YELLOW)⏳ Attente du démarrage de PostgreSQL (5 secondes)...$(NC)"
	@sleep 5
	@echo "$(GREEN)✅ Docker démarré !$(NC)"

.PHONY: docker-down
docker-down: ## Arrêter Docker
	@echo "$(RED)🛑 Arrêt de Docker...$(NC)"
	cd $(API_DIR) && docker-compose down
	@echo "$(GREEN)✅ Docker arrêté !$(NC)"

.PHONY: docker-restart
docker-restart: docker-down docker-up ## Redémarrer Docker

.PHONY: docker-logs
docker-logs: ## Voir les logs Docker
	cd $(API_DIR) && docker-compose logs -f

.PHONY: docker-ps
docker-ps: ## Voir les conteneurs actifs
	cd $(API_DIR) && docker-compose ps

.PHONY: docker-clean
docker-clean: docker-down ## Nettoyer Docker (volumes inclus)
	@echo "$(RED)🧹 Nettoyage complet de Docker...$(NC)"
	cd $(API_DIR) && docker-compose down -v --remove-orphans
	@echo "$(GREEN)✅ Docker nettoyé !$(NC)"

# ============================================
# BASE DE DONNÉES (Flyway)
# ============================================

.PHONY: db-migrate
db-migrate: ## Exécuter les migrations Flyway
	@echo "$(BLUE)🔄 Exécution des migrations Flyway...$(NC)"
	cd $(DB_DIR) && flyway migrate
	@echo "$(GREEN)✅ Migrations appliquées !$(NC)"

.PHONY: db-info
db-info: ## Voir le statut des migrations
	@echo "$(BLUE)ℹ️  Statut des migrations :$(NC)"
	cd $(DB_DIR) && flyway info

.PHONY: db-validate
db-validate: ## Valider les migrations
	@echo "$(BLUE)✅ Validation des migrations...$(NC)"
	cd $(DB_DIR) && flyway validate

.PHONY: db-repair
db-repair: ## Réparer la table de métadonnées Flyway
	@echo "$(YELLOW)🔧 Réparation de Flyway...$(NC)"
	cd $(DB_DIR) && flyway repair

.PHONY: db-clean
db-clean: ## Nettoyer la base de données (DANGER!)
	@echo "$(RED)⚠️  ATTENTION: Cela va SUPPRIMER toutes les données !$(NC)"
	@read -p "Êtes-vous sûr ? (yes/NO): " confirm; \
	if [ "$$confirm" = "yes" ]; then \
		cd $(DB_DIR) && flyway clean; \
		echo "$(GREEN)✅ Base de données nettoyée !$(NC)"; \
	else \
		echo "$(YELLOW)❌ Annulé$(NC)"; \
	fi

.PHONY: db-baseline
db-baseline: ## Créer un baseline (DB existante)
	@echo "$(BLUE)📌 Création du baseline...$(NC)"
	cd $(DB_DIR) && flyway baseline

# ============================================
# PRISMA
# ============================================

.PHONY: prisma-pull
prisma-pull: ## Synchroniser Prisma avec la base de données
	@echo "$(BLUE)🔄 Synchronisation Prisma depuis la DB...$(NC)"
	pnpm exec prisma db pull --schema=prisma/schema.prisma
	@echo "$(GREEN)✅ Prisma synchronisé !$(NC)"

.PHONY: prisma-generate
prisma-generate: ## Générer le client Prisma
	@echo "$(BLUE)⚙️  Génération du client Prisma...$(NC)"
	pnpm exec prisma generate --schema=prisma/schema.prisma
	@echo "$(GREEN)✅ Client Prisma généré !$(NC)"

.PHONY: prisma-studio
prisma-studio: ## Ouvrir Prisma Studio (interface graphique)
	@echo "$(BLUE)🎨 Ouverture de Prisma Studio...$(NC)"
	pnpm exec prisma studio --schema=prisma/schema.prisma

.PHONY: prisma-format
prisma-format: ## Formater le schema Prisma
	@echo "$(BLUE)✨ Formatage du schema Prisma...$(NC)"
	pnpm exec prisma format --schema=prisma/schema.prisma

.PHONY: prisma-validate
prisma-validate: ## Valider le schema Prisma
	@echo "$(BLUE)✅ Validation du schema Prisma...$(NC)"
	pnpm exec prisma validate --schema=prisma/schema.prisma

.PHONY: prisma-sync
prisma-sync: prisma-pull prisma-generate ## Synchroniser et générer Prisma (combo)
	@echo "$(GREEN)✅ Prisma complètement synchronisé !$(NC)"

# ============================================
# SETUP BASE DE DONNÉES (combo)
# ============================================

.PHONY: db-setup
db-setup: db-migrate prisma-sync ## Setup complet de la DB (migration + Prisma)
	@echo "$(GREEN)✅ Base de données prête !$(NC)"

.PHONY: db-reset
db-reset: db-clean db-migrate prisma-sync ## Reset complet de la DB
	@echo "$(GREEN)✅ Base de données réinitialisée !$(NC)"

# ============================================
# API (NestJS)
# ============================================

.PHONY: api-dev
api-dev: ## Démarrer l'API en mode développement
	@echo "$(BLUE)🚀 Démarrage de l'API en mode dev...$(NC)"
	pnpm nx serve api

.PHONY: api-build
api-build: ## Build l'API pour production
	@echo "$(BLUE)🏗️  Build de l'API...$(NC)"
	pnpm nx build api
	@echo "$(GREEN)✅ Build terminé : api/dist/$(NC)"

.PHONY: api-start
api-start: ## Démarrer l'API (production)
	@echo "$(BLUE)🚀 Démarrage de l'API...$(NC)"
	cd $(API_DIR) && node dist/main.js

.PHONY: api-test
api-test: ## Lancer les tests unitaires de l'API
	@echo "$(BLUE)🧪 Tests unitaires de l'API...$(NC)"
	pnpm nx test api

.PHONY: api-test-e2e
api-test-e2e: ## Lancer les tests E2E de l'API
	@echo "$(BLUE)🧪 Tests E2E de l'API...$(NC)"
	pnpm nx e2e api-e2e

.PHONY: api-test-cov
api-test-cov: ## Tests avec couverture de code
	@echo "$(BLUE)🧪 Tests avec couverture...$(NC)"
	pnpm nx test api --coverage

.PHONY: api-lint
api-lint: ## Linter l'API
	@echo "$(BLUE)🔍 Linting de l'API...$(NC)"
	pnpm nx lint api

.PHONY: api-format
api-format: ## Formater le code de l'API
	@echo "$(BLUE)✨ Formatage du code...$(NC)"
	cd $(API_DIR) && pnpm exec prettier --write "src/**/*.ts"

# ============================================
# MOBILE (React Native)
# ============================================

.PHONY: mobile-start
mobile-start: ## Démarrer Metro bundler
	@echo "$(BLUE)📱 Démarrage de Metro...$(NC)"
	cd $(MOBILE_DIR) && pnpm start

.PHONY: mobile-ios
mobile-ios: ## Lancer l'app iOS
	@echo "$(BLUE)🍎 Lancement de l'app iOS...$(NC)"
	cd $(MOBILE_DIR) && pnpm run ios

.PHONY: mobile-android
mobile-android: ## Lancer l'app Android
	@echo "$(BLUE)🤖 Lancement de l'app Android...$(NC)"
	cd $(MOBILE_DIR) && pnpm run android

.PHONY: mobile-web
mobile-web: ## Lancer l'app Web
	@echo "$(BLUE)🌐 Lancement de l'app Web...$(NC)"
	pnpm nx serve mobile

.PHONY: mobile-pods
mobile-pods: ## Installer les pods iOS
	@echo "$(BLUE)📦 Installation des CocoaPods...$(NC)"
	cd $(MOBILE_DIR)/ios && pod install
	@echo "$(GREEN)✅ Pods installés !$(NC)"

.PHONY: mobile-clean-ios
mobile-clean-ios: ## Nettoyer le cache iOS
	@echo "$(BLUE)🧹 Nettoyage iOS...$(NC)"
	cd $(MOBILE_DIR)/ios && xcodebuild clean
	rm -rf $(MOBILE_DIR)/ios/build
	@echo "$(GREEN)✅ Cache iOS nettoyé !$(NC)"

.PHONY: mobile-clean-android
mobile-clean-android: ## Nettoyer le cache Android
	@echo "$(BLUE)🧹 Nettoyage Android...$(NC)"
	cd $(MOBILE_DIR)/android && ./gradlew clean
	@echo "$(GREEN)✅ Cache Android nettoyé !$(NC)"

.PHONY: mobile-build-ios
mobile-build-ios: ## Build iOS
	@echo "$(BLUE)🏗️  Build iOS...$(NC)"
	cd $(MOBILE_DIR)/ios && xcodebuild -workspace Mobile.xcworkspace -scheme Mobile -configuration Release

.PHONY: mobile-build-android
mobile-build-android: ## Build Android
	@echo "$(BLUE)🏗️  Build Android...$(NC)"
	cd $(MOBILE_DIR)/android && ./gradlew assembleRelease

# ============================================
# TESTS & QUALITÉ
# ============================================

.PHONY: test
test: ## Lancer tous les tests
	@echo "$(BLUE)🧪 Lancement de tous les tests...$(NC)"
	pnpm nx run-many -t test

.PHONY: test-affected
test-affected: ## Tester uniquement les projets affectés
	@echo "$(BLUE)🧪 Tests des projets affectés...$(NC)"
	pnpm nx affected -t test

.PHONY: lint
lint: ## Linter tout le monorepo
	@echo "$(BLUE)🔍 Linting du monorepo...$(NC)"
	pnpm nx run-many -t lint

.PHONY: lint-affected
lint-affected: ## Linter uniquement les projets affectés
	@echo "$(BLUE)🔍 Linting des projets affectés...$(NC)"
	pnpm nx affected -t lint

.PHONY: format
format: ## Formater tout le code
	@echo "$(BLUE)✨ Formatage du code...$(NC)"
	pnpm exec prettier --write "**/*.{ts,tsx,js,jsx,json,md}"

# ============================================
# NETTOYAGE
# ============================================

.PHONY: clean
clean: ## Nettoyer les fichiers générés
	@echo "$(BLUE)🧹 Nettoyage des fichiers générés...$(NC)"
	rm -rf node_modules
	rm -rf $(API_DIR)/dist
	rm -rf $(MOBILE_DIR)/dist
	rm -rf .nx
	@echo "$(GREEN)✅ Nettoyage terminé !$(NC)"

.PHONY: clean-all
clean-all: clean docker-clean ## Nettoyage complet (node_modules + Docker)
	@echo "$(GREEN)✅ Nettoyage complet terminé !$(NC)"

# ============================================
# DÉVELOPPEMENT
# ============================================

.PHONY: dev
dev: docker-up api-dev ## Démarrer l'environnement de développement complet

.PHONY: dev-full
dev-full: docker-up ## Démarrer API + Mobile en parallèle
	@echo "$(BLUE)🚀 Démarrage complet de l'environnement de dev...$(NC)"
	@trap 'kill 0' SIGINT; \
	pnpm nx serve api & \
	cd $(MOBILE_DIR) && pnpm start

# ============================================
# UTILITAIRES
# ============================================

.PHONY: logs-api
logs-api: ## Voir les logs de l'API
	pnpm nx serve api --verbose

.PHONY: logs-db
logs-db: docker-logs ## Voir les logs de PostgreSQL

.PHONY: psql
psql: ## Se connecter à PostgreSQL via psql
	@echo "$(BLUE)🗄️  Connexion à PostgreSQL...$(NC)"
	cd $(API_DIR) && docker-compose exec postgres psql -U betting_user -d betting_app

.PHONY: redis-cli
redis-cli: ## Se connecter à Redis
	@echo "$(BLUE)📮 Connexion à Redis...$(NC)"
	cd $(API_DIR) && docker-compose exec redis redis-cli

.PHONY: graph
graph: ## Visualiser le graphe de dépendances Nx
	@echo "$(BLUE)📊 Génération du graphe...$(NC)"
	pnpm nx graph

.PHONY: check
check: lint test ## Vérifier le code (lint + tests)
	@echo "$(GREEN)✅ Vérifications terminées !$(NC)"

# ============================================
# CI/CD
# ============================================

.PHONY: ci
ci: install lint test-affected api-build ## Pipeline CI complet
	@echo "$(GREEN)✅ Pipeline CI terminé !$(NC)"

.PHONY: affected
affected: ## Voir les projets affectés par les changements
	@echo "$(BLUE)📊 Projets affectés :$(NC)"
	pnpm nx affected:graph

# ============================================
# INFORMATIONS
# ============================================

.PHONY: info
info: ## Afficher les informations du projet
	@echo ""
	@echo "$(BLUE)═══════════════════════════════════════════════════════════$(NC)"
	@echo "$(BLUE)   📊 Informations du projet$(NC)"
	@echo "$(BLUE)═══════════════════════════════════════════════════════════$(NC)"
	@echo ""
	@echo "$(GREEN)Monorepo :$(NC) PronoApp"
	@echo "$(GREEN)Gestionnaire de paquets :$(NC) pnpm"
	@echo "$(GREEN)Framework monorepo :$(NC) Nx"
	@echo ""
	@echo "$(YELLOW)Projets :$(NC)"
	@echo "  - $(BLUE)api$(NC)          : Backend NestJS"
	@echo "  - $(BLUE)api-e2e$(NC)      : Tests E2E"
	@echo "  - $(BLUE)mobile$(NC)       : App React Native"
	@echo ""
	@echo "$(YELLOW)Base de données :$(NC)"
	@pnpm nx run-many -t db-info 2>/dev/null || cd $(DB_DIR) && flyway info
	@echo ""

.PHONY: version
version: ## Afficher les versions des outils
	@echo ""
	@echo "$(BLUE)═══════════════════════════════════════════════════════════$(NC)"
	@echo "$(BLUE)   📦 Versions des outils$(NC)"
	@echo "$(BLUE)═══════════════════════════════════════════════════════════$(NC)"
	@echo ""
	@echo "$(GREEN)Node.js :$(NC) $$(node --version)"
	@echo "$(GREEN)pnpm :$(NC) $$(pnpm --version)"
	@echo "$(GREEN)Nx :$(NC) $$(pnpm nx --version)"
	@echo "$(GREEN)Flyway :$(NC) $$(flyway -v 2>/dev/null | head -n1 || echo 'Non installé')"
	@echo "$(GREEN)Docker :$(NC) $$(docker --version | cut -d' ' -f3 | tr -d ',')"
	@echo ""