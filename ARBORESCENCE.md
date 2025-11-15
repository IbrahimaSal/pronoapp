# Arborescence du projet PronoApp

## Vue d'ensemble

Ce projet est un monorepo Nx contenant :
- **API** : Backend NestJS avec base de données PostgreSQL et migrations Flyway
- **Mobile** : Application React Native (iOS et Android)
- **Tests E2E** : Tests end-to-end pour l'API

---

## Structure complète

```
pronoapp/
│
├── .gitignore                          # Fichiers ignorés par Git
├── .nx/                                # Cache Nx (généré)
│
├── api/                                # 🚀 API Backend (NestJS)
│   ├── .env                            # Variables d'environnement (non versionné)
│   ├── docker-compose.yml              # Configuration Docker pour PostgreSQL
│   ├── eslint.config.mjs               # Configuration ESLint
│   ├── jest.config.ts                  # Configuration Jest
│   ├── project.json                    # Configuration Nx pour l'API
│   ├── tsconfig.app.json               # TypeScript config pour l'app
│   ├── tsconfig.json                   # TypeScript config principal
│   ├── tsconfig.spec.json              # TypeScript config pour les tests
│   ├── webpack.config.js               # Configuration Webpack
│   │
│   ├── database/                       # 📊 Base de données
│   │   ├── flyway.conf                 # Configuration Flyway (migrations)
│   │   └── migrations/                 # Scripts de migration SQL
│   │       └── V1.0.0__authentication.sql
│   │
│   └── src/                            # Code source de l'API
│       ├── main.ts                     # Point d'entrée de l'application
│       ├── assets/                     # Assets statiques
│       └── app/                        # Module principal
│           ├── app.controller.ts       # Contrôleur principal
│           ├── app.controller.spec.ts  # Tests du contrôleur
│           ├── app.module.ts           # Module principal NestJS
│           ├── app.service.ts          # Service principal
│           └── app.service.spec.ts     # Tests du service
│
├── api-e2e/                            # 🧪 Tests E2E pour l'API
│   ├── eslint.config.mjs
│   ├── jest.config.ts
│   ├── project.json
│   ├── tsconfig.json
│   ├── tsconfig.spec.json
│   └── src/
│       ├── api/
│       │   └── api.spec.ts             # Tests E2E
│       └── support/
│           ├── global-setup.ts         # Configuration globale des tests
│           ├── global-teardown.ts      # Nettoyage après tests
│           └── test-setup.ts           # Configuration des tests
│
├── mobile/                             # 📱 Application Mobile (React Native)
│   ├── app.json                        # Configuration de l'app
│   ├── Gemfile                         # Dépendances Ruby (pour iOS)
│   ├── index.html                      # Point d'entrée web
│   ├── metro.config.js                 # Configuration Metro bundler
│   ├── package.json                    # Dépendances npm du mobile
│   ├── project.json                    # Configuration Nx pour le mobile
│   ├── tsconfig.app.json               # TypeScript config pour l'app
│   ├── tsconfig.json                   # TypeScript config principal
│   ├── vite.config.ts                  # Configuration Vite (pour web)
│   │
│   ├── android/                        # 🤖 Application Android
│   │   ├── build.gradle                # Configuration Gradle principal
│   │   ├── gradle.properties           # Propriétés Gradle
│   │   ├── gradlew                     # Wrapper Gradle (Unix)
│   │   ├── gradlew.bat                 # Wrapper Gradle (Windows)
│   │   ├── settings.gradle             # Configuration des modules
│   │   │
│   │   ├── app/                        # Module application Android
│   │   │   ├── build.gradle            # Configuration Gradle de l'app
│   │   │   ├── debug.keystore          # Clé de signature debug
│   │   │   ├── proguard-rules.pro      # Règles ProGuard
│   │   │   └── src/
│   │   │       ├── debug/
│   │   │       │   └── AndroidManifest.xml
│   │   │       └── main/
│   │   │           ├── AndroidManifest.xml
│   │   │           ├── java/
│   │   │           │   └── com/
│   │   │           │       └── [fichiers Kotlin]
│   │   │           └── res/             # Ressources Android
│   │   │               ├── drawable/
│   │   │               ├── mipmap-hdpi/
│   │   │               ├── mipmap-mdpi/
│   │   │               ├── mipmap-xhdpi/
│   │   │               ├── mipmap-xxhdpi/
│   │   │               ├── mipmap-xxxhdpi/
│   │   │               └── values/
│   │   │
│   │   └── gradle/
│   │       └── wrapper/
│   │           ├── gradle-wrapper.jar
│   │           └── gradle-wrapper.properties
│   │
│   ├── ios/                            # 🍎 Application iOS
│   │   ├── build/                      # Fichiers générés (non versionné)
│   │   │   └── generated/
│   │   │       └── ios/                # Code généré par React Native
│   │   │
│   │   ├── Mobile/                     # Projet Xcode principal
│   │   │   ├── AppDelegate.swift       # Point d'entrée iOS
│   │   │   ├── Info.plist              # Configuration de l'app iOS
│   │   │   ├── LaunchScreen.storyboard # Écran de lancement
│   │   │   ├── PrivacyInfo.xcprivacy   # Informations de confidentialité
│   │   │   └── Images.xcassets/        # Assets images iOS
│   │   │       ├── AppIcon.appiconset/
│   │   │       └── Contents.json
│   │   │
│   │   ├── Mobile.xcodeproj/           # Projet Xcode
│   │   │   ├── project.pbxproj         # Configuration du projet
│   │   │   └── xcshareddata/
│   │   │       └── xcschemes/
│   │   │           └── Mobile.xcscheme
│   │   │
│   │   ├── Mobile.xcworkspace/         # Workspace Xcode
│   │   │   └── contents.xcworkspacedata
│   │   │
│   │   ├── Podfile                     # Dépendances CocoaPods
│   │   ├── Podfile.lock                # Version verrouillée des pods
│   │   ├── .xcode.env                  # Variables d'environnement Xcode
│   │   ├── .xcode.env.local            # Variables locales (non versionné)
│   │   │
│   │   └── Pods/                       # Dépendances CocoaPods (non versionné)
│   │       ├── boost/
│   │       ├── DoubleConversion/
│   │       ├── fast_float/
│   │       ├── fmt/
│   │       ├── glog/
│   │       ├── Headers/
│   │       ├── hermes-engine/
│   │       ├── hermes-engine-artifacts/
│   │       ├── Local Podspecs/
│   │       ├── Manifest.lock
│   │       ├── Pods.xcodeproj/
│   │       ├── RCT-Folly/
│   │       ├── SocketRocket/
│   │       └── Target Support Files/
│   │
│   ├── public/                         # Assets publics (web)
│   │   └── favicon.ico
│   │
│   └── src/                            # Code source React Native
│       ├── main.tsx                    # Point d'entrée mobile
│       ├── main-web.tsx                # Point d'entrée web
│       ├── app/
│       │   └── App.tsx                 # Composant principal
│       └── assets/                     # Assets de l'application
│
├── node_modules/                       # Dépendances npm (non versionné)
│
├── error.log                           # Logs d'erreur (non versionné)
│
├── nx.json                             # Configuration Nx workspace
├── package.json                        # Dépendances racine et scripts
├── pnpm-lock.yaml                      # Lock file pnpm
├── pnpm-workspace.yaml                 # Configuration workspace pnpm
│
├── tsconfig.base.json                  # Configuration TypeScript de base
├── jest.config.ts                      # Configuration Jest globale
├── jest.preset.js                      # Preset Jest
├── eslint.config.mjs                   # Configuration ESLint globale
│
└── README.md                           # Documentation du projet
```

---

## Description des répertoires principaux

### 📁 `api/`
Backend NestJS avec :
- Configuration Docker Compose pour PostgreSQL
- Migrations Flyway pour la gestion du schéma de base de données
- Structure modulaire NestJS standard

### 📁 `mobile/`
Application React Native multi-plateforme :
- Support iOS (Xcode, CocoaPods)
- Support Android (Gradle)
- Support Web (Vite)
- Configuration Metro pour le bundling

### 📁 `api-e2e/`
Tests end-to-end pour valider le fonctionnement complet de l'API.

### 📁 Racine
Configuration du monorepo Nx :
- Gestion des dépendances avec pnpm
- Configuration TypeScript partagée
- Configuration ESLint et Jest globales

---

## Technologies utilisées

- **Monorepo** : Nx
- **Backend** : NestJS, PostgreSQL, Flyway
- **Mobile** : React Native 0.79.3
- **Web** : React 19, Vite
- **Gestionnaire de paquets** : pnpm
- **Tests** : Jest, Vitest
- **Linting** : ESLint
- **TypeScript** : 5.9.2

---

## Notes importantes

- Les dossiers `node_modules/`, `build/`, `.nx/`, et `Pods/` sont ignorés par Git
- Le fichier `.env` de l'API contient les variables d'environnement sensibles
- Les migrations Flyway suivent le format `V{version}__{description}.sql`
- L'application mobile supporte iOS, Android et Web

