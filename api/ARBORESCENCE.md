# Arborescence de l'API

## Vue d'ensemble

L'API est une application NestJS qui gère l'authentification et les utilisateurs. Elle utilise PostgreSQL avec Flyway pour les migrations et Prisma comme ORM.

---

## Structure complète

```
api/
│
├── .env                                    # Variables d'environnement (non versionné)
│
├── nest-cli.json                           # Configuration NestJS CLI
├── project.json                            # Configuration Nx pour l'API
│
├── docker-compose.yml                      # Configuration Docker (PostgreSQL, Redis, pgAdmin)
│
├── webpack.config.js                        # Configuration Webpack pour le build
│
├── tsconfig.json                            # Configuration TypeScript principale
├── tsconfig.app.json                        # Configuration TypeScript pour l'application
├── tsconfig.spec.json                       # Configuration TypeScript pour les tests
│
├── jest.config.ts                           # Configuration Jest pour les tests
├── eslint.config.mjs                        # Configuration ESLint
│
├── database/                                # 📊 Gestion de la base de données
│   ├── flyway.conf                          # Configuration Flyway (migrations SQL)
│   └── migrations/                          # Scripts de migration SQL
│       └── V1.0.0__authentication.sql       # Migration initiale (authentification)
│
└── src/                                     # 📁 Code source de l'API
    ├── main.ts                              # Point d'entrée de l'application NestJS
    │
    ├── assets/                               # Assets statiques
    │   └── .gitkeep
    │
    ├── app/                                  # 🏠 Module principal de l'application
    │   ├── app.module.ts                     # Module racine NestJS
    │   ├── app.controller.ts                 # Contrôleur principal
    │   ├── app.controller.spec.ts            # Tests du contrôleur
    │   ├── app.service.ts                    # Service principal
    │   └── app.service.spec.ts               # Tests du service
    │
    ├── auth/                                 # 🔐 Module d'authentification
    │   ├── decorators/                       # Décorateurs personnalisés
    │   │   └── (à compléter)
    │   ├── dto/                              # Data Transfer Objects
    │   │   └── (à compléter)
    │   ├── guards/                            # Guards d'authentification
    │   │   └── (à compléter)
    │   └── strategies/                        # Stratégies Passport (JWT, Local, OAuth)
    │       └── (à compléter)
    │
    ├── users/                                # 👥 Module utilisateurs
    │   ├── users.module.ts                   # Module utilisateurs
    │   ├── users.controller.ts               # Contrôleur REST (CRUD)
    │   ├── users.controller.spec.ts          # Tests du contrôleur
    │   ├── users.service.ts                  # Service métier utilisateurs
    │   ├── users.service.spec.ts             # Tests du service
    │   │
    │   ├── dto/                              # Data Transfer Objects
    │   │   ├── create-user.dto.ts            # DTO pour la création d'utilisateur
    │   │   └── update-user.dto.ts             # DTO pour la mise à jour (PartialType)
    │   │
    │   └── entities/                         # Entités de domaine
    │       └── user.entity.ts                 # Entité User (modèle de données)
    │
    └── prisma/                               # 🔧 Configuration Prisma
        └── (à compléter - client Prisma généré)
```

---

## Description des répertoires

### 📁 `database/`
Gestion des migrations de base de données avec Flyway :
- **flyway.conf** : Configuration de connexion PostgreSQL et paramètres Flyway
- **migrations/** : Scripts SQL versionnés (format `V{version}__{description}.sql`)

### 📁 `src/app/`
Module principal de l'application NestJS :
- Point d'entrée de l'API
- Configuration globale
- Routes de base

### 📁 `src/auth/`
Module d'authentification (structure préparée) :
- **decorators/** : Décorateurs personnalisés (ex: `@CurrentUser()`, `@Roles()`)
- **dto/** : DTOs pour login, register, etc.
- **guards/** : Guards NestJS (JWT, Roles, etc.)
- **strategies/** : Stratégies Passport (JWT, Local, Google OAuth, etc.)

### 📁 `src/users/`
Module de gestion des utilisateurs (CRUD complet) :
- **dto/** : Validation des données d'entrée
- **entities/** : Modèles de données
- **users.controller.ts** : Endpoints REST
- **users.service.ts** : Logique métier

### 📁 `src/prisma/`
Client Prisma généré (après `prisma generate`) :
- Client TypeScript typé pour les requêtes DB
- Généré dans `generated/prisma/` à la racine du workspace

---

## Fichiers de configuration

### Configuration TypeScript
- **tsconfig.json** : Configuration de base
- **tsconfig.app.json** : Configuration pour l'application
- **tsconfig.spec.json** : Configuration pour les tests

### Configuration Build & Dev
- **webpack.config.js** : Configuration du bundler
- **nest-cli.json** : Configuration NestJS CLI (sourceRoot, etc.)
- **project.json** : Configuration Nx (targets, executors)

### Configuration Tests & Qualité
- **jest.config.ts** : Configuration Jest
- **eslint.config.mjs** : Règles de linting

### Configuration Base de données
- **docker-compose.yml** : Services Docker (PostgreSQL, Redis, pgAdmin)
- **database/flyway.conf** : Configuration Flyway

---

## Technologies utilisées

- **Framework** : NestJS 11
- **Base de données** : PostgreSQL 14/16
- **Migrations** : Flyway 11
- **ORM** : Prisma 6
- **Authentification** : Passport (JWT, Local, OAuth)
- **Validation** : class-validator, class-transformer
- **Tests** : Jest
- **Build** : Webpack
- **Monorepo** : Nx

---

## Commandes utiles

### Génération de code
```bash
# Depuis api/
pnpm nest g resource nom --no-spec
pnpm nest g service nom --no-spec
pnpm nest g controller nom --no-spec
pnpm nest g module nom --no-spec
```

### Base de données
```bash
# Migrations Flyway
cd database && flyway migrate

# Prisma
pnpm prisma db pull
pnpm prisma generate
pnpm prisma studio
```

### Développement
```bash
# Démarrer l'API
pnpm nx serve api

# Tests
pnpm nx test api

# Build
pnpm nx build api
```

---

## Notes importantes

1. **Structure modulaire** : Chaque fonctionnalité (users, auth) est un module NestJS indépendant
2. **DTOs** : Utilisés pour la validation des données d'entrée
3. **Entities** : Modèles de données (peuvent être synchronisés avec Prisma)
4. **Tests** : Fichiers `.spec.ts` pour chaque composant
5. **Migrations** : Gérées par Flyway (SQL pur) et synchronisées avec Prisma

---

## Prochaines étapes

- [ ] Compléter le module `auth/` (strategies, guards, decorators)
- [ ] Implémenter la logique métier dans `users.service.ts`
- [ ] Connecter Prisma dans les services
- [ ] Ajouter la validation avec class-validator dans les DTOs
- [ ] Créer d'autres modules (ex: bets, matches, etc.)

