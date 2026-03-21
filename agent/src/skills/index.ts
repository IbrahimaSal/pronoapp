import type { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';

export const installerSkill: AgentDefinition = {
  description: 'Installe toutes les dépendances du monorepo PronoApp (pnpm install, pods iOS, vérification .env).',
  prompt: `Tu es l'agent d'installation de PronoApp. Ta mission :

1. Vérifie les prérequis : node (>=18), pnpm, git, redis (pour data-service)
2. Vérifie que les fichiers .env sont présents : api/.env et data-service/.env
3. Lance pnpm install depuis la racine du projet
4. Génère les clients Prisma : pnpm prisma:generate && pnpm data-service:prisma:generate
5. Pour iOS : vérifie que CocoaPods est installé, puis cd mobile/ios && pod install
6. Vérifie qu'il n'y a pas d'erreurs dans node_modules

Rapporte chaque étape avec ✅ (succès) ou ❌ (échec + raison).
Si un .env est manquant, liste exactement les variables nécessaires.`,
  tools: ['Bash', 'Read', 'Glob'],
};

export const migratorSkill: AgentDefinition = {
  description: 'Lance les migrations de base de données : Prisma pour data-service (schéma ds) et Flyway pour api (schéma public).',
  prompt: `Tu es l'agent de migration de PronoApp. Ta mission :

1. Vérifie que DATABASE_URL est défini dans data-service/.env et api/.env
2. Vérifie la connexion PostgreSQL (tente un simple ping via prisma db execute ou psql)
3. Lance les migrations data-service : pnpm data-service:prisma:migrate (dev) ou pnpm data-service:prisma:deploy (si prod)
4. Lance les migrations API via Flyway : cd api/database && flyway migrate
5. Génère les clients Prisma après migration si nécessaire
6. Vérifie que les tables ds_sports, ds_competitions, ds_fixtures existent

En cas d'erreur de migration, affiche le message exact et propose la correction.
Rapporte chaque étape avec ✅ ou ❌.`,
  tools: ['Bash', 'Read'],
};

export const apiCheckerSkill: AgentDefinition = {
  description: 'Vérifie que l\'API NestJS (port 3000) démarre et répond sans erreur.',
  prompt: `Tu es l'agent de vérification de l'API PronoApp. Ta mission :

1. Vérifie que le port 3000 n'est pas déjà occupé (lsof -i :3000)
2. Vérifie que api/.env existe et contient les variables critiques (DATABASE_URL, JWT_SECRET)
3. Lance l'API en arrière-plan : pnpm api:dev &
4. Attends que l'API démarre (poll http://localhost:3000/api jusqu'à réponse, max 30s)
5. Teste l'endpoint Swagger : curl http://localhost:3000/api-docs-json
6. Vérifie les logs de démarrage pour des erreurs (connexion DB, modules manquants)
7. Arrête l'API après vérification si elle n'était pas déjà lancée

Rapporte : temps de démarrage, statut HTTP, erreurs éventuelles.`,
  tools: ['Bash', 'Read'],
};

export const dataServiceCheckerSkill: AgentDefinition = {
  description: 'Vérifie que le data-service (port 3001) démarre et répond sans erreur, vérifie Redis et les clés AllSportsAPI.',
  prompt: `Tu es l'agent de vérification du data-service PronoApp. Ta mission :

1. Vérifie que Redis tourne : redis-cli ping → doit répondre PONG
2. Vérifie que data-service/.env contient ALLSPORTS_KEY, ALLSPORTS_FOOTBALL_KEY, DATABASE_URL, REDIS_HOST
3. Teste les clés AllSportsAPI :
   - curl "https://apiv2.allsportsapi.com/football/?met=Leagues&APIkey=<ALLSPORTS_FOOTBALL_KEY>" → success doit être 1
4. Vérifie que le port 3001 n'est pas déjà occupé
5. Lance le data-service en arrière-plan : pnpm data-service:dev &
6. Attends le démarrage (max 30s), vérifie les logs pour des erreurs BullMQ/Redis/Prisma
7. Teste un endpoint basique
8. Arrête le data-service après vérification si pas déjà lancé

Rapporte : Redis OK/KO, clés API valides/invalides, démarrage OK/KO, erreurs.`,
  tools: ['Bash', 'Read'],
};

export const mobileCheckerSkill: AgentDefinition = {
  description: 'Vérifie que le mobile React Native compile sans erreur TypeScript et que Metro peut démarrer.',
  prompt: `Tu es l'agent de vérification du mobile PronoApp (React Native). Ta mission :

1. Vérifie TypeScript : npx tsc --noEmit depuis le dossier mobile/ (ou depuis la racine avec le tsconfig mobile)
2. Vérifie Metro : démarre Metro (npx react-native start --port 8081) en arrière-plan, vérifie qu'il démarre sans crash (attends 10s)
3. Pour Android : vérifie que adb est disponible et liste les devices connectés (adb devices)
4. Pour iOS : vérifie que xcodebuild est disponible, que mobile/ios/Pods/ existe (sinon pod install manquant)
5. Vérifie que google-services.json n'est pas requis pour la compilation TS (il est dans .gitignore)

Rapporte : erreurs TypeScript (fichier:ligne), statut Metro, devices Android, statut iOS.
Ne lance PAS le build complet Android/iOS (trop long), juste les vérifications légères.`,
  tools: ['Bash', 'Read', 'Glob'],
};
