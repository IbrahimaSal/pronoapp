# App business is friend

<a alt="Nx logo" href="https://nx.dev" target="_blank" rel="noreferrer"><img src="https://raw.githubusercontent.com/nrwl/nx/master/images/nx-logo.png" width="45"></a>

✨ Your new, shiny [Nx workspace](https://nx.dev) is almost ready ✨.

[Learn more about this workspace setup and its capabilities](https://nx.dev/getting-started/intro#learn-nx?utm_source=nx_project&amp;utm_medium=readme&amp;utm_campaign=nx_projects) or run `npx nx graph` to visually explore what was created. Now, let's get you up to speed!

## Finish your CI setup

[Click here to finish setting up your workspace!](https://cloud.nx.app/connect/HXFbDxLTnu)


## Run tasks

To run tasks with Nx use:

```sh
npx nx <target> <project-name>
```

For example:

```sh
npx nx build myproject
```

These targets are either [inferred automatically](https://nx.dev/concepts/inferred-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or defined in the `project.json` or `package.json` files.

[More about running tasks in the docs &raquo;](https://nx.dev/features/run-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Add new projects

While you could add new projects to your workspace manually, you might want to leverage [Nx plugins](https://nx.dev/concepts/nx-plugins?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) and their [code generation](https://nx.dev/features/generate-code?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) feature.

To install a new plugin you can use the `nx add` command. Here's an example of adding the React plugin:
```sh
npx nx add @nx/react
```

Use the plugin's generator to create new projects. For example, to create a new React app or library:

```sh
# Generate an app
npx nx g @nx/react:app demo

# Generate a library
npx nx g @nx/react:lib some-lib
```

You can use `npx nx list` to get a list of installed plugins. Then, run `npx nx list <plugin-name>` to learn about more specific capabilities of a particular plugin. Alternatively, [install Nx Console](https://nx.dev/getting-started/editor-setup?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) to browse plugins and generators in your IDE.

[Learn more about Nx plugins &raquo;](https://nx.dev/concepts/nx-plugins?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) | [Browse the plugin registry &raquo;](https://nx.dev/plugin-registry?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)


[Learn more about Nx on CI](https://nx.dev/ci/intro/ci-with-nx#ready-get-started-with-your-provider?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Install Nx Console

Nx Console is an editor extension that enriches your developer experience. It lets you run tasks, generate code, and improves code autocompletion in your IDE. It is available for VSCode and IntelliJ.

[Install Nx Console &raquo;](https://nx.dev/getting-started/editor-setup?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Useful links

Learn more:

- [Learn more about this workspace setup](https://nx.dev/getting-started/intro#learn-nx?utm_source=nx_project&amp;utm_medium=readme&amp;utm_campaign=nx_projects)
- [Learn about Nx on CI](https://nx.dev/ci/intro/ci-with-nx?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Releasing Packages with Nx release](https://nx.dev/features/manage-releases?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [What are Nx plugins?](https://nx.dev/concepts/nx-plugins?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

And join the Nx community:
- [Discord](https://go.nx.dev/community)
- [Follow us on X](https://twitter.com/nxdevtools) or [LinkedIn](https://www.linkedin.com/company/nrwl)
- [Our Youtube channel](https://www.youtube.com/@nxdevtools)
- [Our blog](https://nx.dev/blog?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)



# 🚀 Guide de Setup - PronoApp

Ce guide vous explique comment démarrer le projet avec **Docker** ou **PostgreSQL local**.

---

## 📋 Prérequis

- **Node.js** ≥ 18.12 (recommandé: v20 LTS)
- **pnpm** (installé automatiquement avec Node.js)
- **Flyway** ([installation](#installation-de-flyway))

---

## 🎯 Option 1 : Setup avec Docker (recommandé)

### Avantages
✅ Environnement isolé et reproductible  
✅ Pas besoin d'installer PostgreSQL/Redis localement  
✅ Facile à démarrer/arrêter  
✅ Même configuration pour toute l'équipe  

### Étapes

#### 1. Installer Docker Desktop
- Télécharger : https://www.docker.com/products/docker-desktop
- Installer et démarrer l'application
- Vérifier : `docker --version`

#### 2. Setup automatique
```bash
# Auto-détecte Docker et fait tout le setup
make setup

# Ou forcer le mode Docker
make setup-docker
```

#### 3. C'est tout ! ✅

Les commandes suivantes démarreront automatiquement Docker :
```bash
make api-dev        # Démarre l'API (démarre Docker si nécessaire)
make prisma-studio  # Ouvre l'interface DB
make db-info        # Voir les migrations
```

#### Gestion de Docker
```bash
make docker-up      # Démarrer PostgreSQL + Redis
make docker-down    # Arrêter
make docker-logs    # Voir les logs
make docker-ps      # Voir les conteneurs
make docker-clean   # Nettoyer complètement
```

---

## 🏠 Option 2 : Setup avec PostgreSQL local

### Avantages
✅ Pas besoin de Docker  
✅ Performance légèrement meilleure  
✅ Utilisation de services système natifs  

### Étapes

#### 1. Installation complète automatique
```bash
# Installe PostgreSQL, Redis et configure tout
make local-install
```

**OU installation manuelle :**

#### 2. Installer PostgreSQL
```bash
brew install postgresql@16
brew services start postgresql@16
```

#### 3. Installer Redis (optionnel)
```bash
brew install redis
brew services start redis
```

#### 4. Initialiser la base de données
```bash
make postgres-init-db
```

#### 5. Setup du projet
```bash
make setup-local
```

#### Gestion des services locaux
```bash
make local-start      # Démarrer PostgreSQL + Redis
make local-stop       # Arrêter
make postgres-status  # Voir le statut PostgreSQL
make redis-status     # Voir le statut Redis
```

---

## 🔄 Basculer entre Docker et Local

Le Makefile détecte automatiquement le mode :

```bash
# Si Docker est lancé → utilise Docker
# Si Docker est éteint → utilise PostgreSQL local

make setup          # Auto-détection
make api-dev        # Fonctionne dans les deux modes
make psql           # Se connecte au bon PostgreSQL
make redis-cli      # Se connecte au bon Redis
```

**Forcer un mode :**
```bash
make setup-docker   # Force Docker
make setup-local    # Force PostgreSQL local
```

---

## 🛠️ Installation de Flyway

### Via Homebrew (Mac/Linux)
```bash
brew install flyway
flyway -v
```

### Via téléchargement direct
```bash
# Télécharger
wget https://repo1.maven.org/maven2/org/flywaydb/flyway-commandline/10.4.1/flyway-commandline-10.4.1-macosx-x64.tar.gz

# Extraire
tar -xzf flyway-commandline-10.4.1-macosx-x64.tar.gz

# Ajouter au PATH
export PATH=$PATH:$(pwd)/flyway-10.4.1
```

### Via Docker (pas d'installation)
Le Makefile peut utiliser Flyway via Docker si nécessaire.

---

## 📊 Vérifier l'installation

```bash
# Voir toutes les commandes disponibles
make help

# Vérifier les versions
make version

# Vérifier la connexion DB
make check-db

# Voir le statut des migrations
make db-info
```

---

## 🚀 Workflows de développement

### Premier lancement
```bash
# 1. Setup complet
make setup

# 2. Vérifier que tout fonctionne
make db-info
make prisma-studio

# 3. Démarrer l'API
make api-dev

# 4. Dans un autre terminal, démarrer le mobile
make mobile-ios       # ou make mobile-android
```

### Développement quotidien

**Avec Docker :**
```bash
make docker-up        # Démarrer la DB
make api-dev          # Démarrer l'API
```

**Avec PostgreSQL local :**
```bash
make local-start      # Démarrer PostgreSQL + Redis
make api-dev          # Démarrer l'API
```

### Après une nouvelle migration
```bash
make db-migrate       # Appliquer la migration
make prisma-sync      # Synchroniser Prisma
```

### Avant un commit
```bash
make check            # Lint + tests
```

---

## 🔍 Dépannage

### "Docker daemon not running"
```bash
# Solution 1 : Démarrer Docker Desktop
open -a Docker

# Solution 2 : Utiliser PostgreSQL local
make setup-local
```

### "PostgreSQL connection refused"
```bash
# Vérifier le statut
make postgres-status

# Démarrer PostgreSQL
make postgres-start

# Réinitialiser la DB
make postgres-init-db
```

### "Flyway command not found"
```bash
# Installer Flyway
brew install flyway

# Vérifier
flyway -v
```

### "pnpm: command not found"
```bash
# Installer pnpm
npm install -g pnpm

# Vérifier
pnpm --version
```

### Problème de permissions PostgreSQL
```bash
# Donner les permissions à l'utilisateur
psql postgres -c "ALTER USER betting_user WITH SUPERUSER;"
```

---

## 📦 Commandes utiles

### Base de données
```bash
make db-migrate       # Appliquer les migrations
make db-info          # Voir le statut
make db-validate      # Valider les migrations
make db-reset         # Reset complet (DANGER!)
```

### Prisma
```bash
make prisma-pull      # Sync depuis la DB
make prisma-generate  # Générer le client
make prisma-studio    # Interface graphique
make prisma-sync      # pull + generate
```

### API
```bash
make api-dev          # Mode développement
make api-build        # Build production
make api-test         # Tests unitaires
make api-lint         # Linter
```

### Mobile
```bash
make mobile-ios       # iOS
make mobile-android   # Android
make mobile-web       # Web
make mobile-pods      # Installer CocoaPods
```

### Nettoyage
```bash
make clean            # Nettoyer node_modules et builds
make docker-clean     # Nettoyer Docker
make clean-all        # Nettoyage complet
```

---

## 🎓 En savoir plus

- Documentation NestJS : https://docs.nestjs.com
- Documentation Prisma : https://www.prisma.io/docs
- Documentation Flyway : https://flywaydb.org/documentation
- Documentation React Native : https://reactnative.dev

---

## 💬 Support

Si vous rencontrez des problèmes :

1. Vérifier les versions : `make version`
2. Vérifier les logs : `make logs-db` ou `make logs-api`
3. Consulter ce guide
4. Demander de l'aide à l'équipe

---

Bon développement ! 🚀