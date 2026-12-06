# Histoire de l'architecture de MatchFlair

> Reconstituée le 2026-12-06 à partir de l'historique git (222 commits depuis le 2025-10-28, branches comprises),
> des tickets `docs/us/`, des spécifications `docs/`, de la `ROADMAP.md` de février 2026, du rapport de coûts du
> 2026-05-23 et des sessions de travail conservées (novembre et décembre 2026). Les décisions sont détaillées dans
> les [ADR](./adr/README.md). Quand une motivation n'est écrite nulle part, l'ADR le dit.

## Vue d'ensemble

```
2025-10   2025-12        2026-02          2026-03            2026-05              2026-06            2026-07  2026-11   2026-12
   │         │              │                │                  │                    │                  │        │         │
 NX +     Auth JWT       Docker,          data-service       Rôles, points        football-data     Neon     compte    Prod HTTPS,
 NestJS + + OAuth,       Terraform,       séparé, base       configurables,       gratuit,          direct,  AWS       Play Store,
 RN CLI   Neon           EC2, CI/CD,      partagée (ds),     tests sur base       football seul,    sans     fermé     web Next.js
 Flyway                  Firebase         Redis pub/sub,     réelle, mode         cotes, points     pooler             BFF, libs
                                          AllSports          veille               en direct                            partagées
 ADR-001   ADR-003/004   ADR-005/006/007  ADR-008..012       ADR-013..017         ADR-018..020      ADR-021            ADR-022..029
```

## 1. Fondations (octobre 2025 à février 2026)

Un monorepo NX avec une API NestJS et une app React Native CLI (ADR-001). Le schéma est d'abord versionné par
Flyway, Prisma servant de client (ADR-002). L'authentification repose sur des JWT d'accès et de renouvellement, et
sur la vérification côté API des `idToken` Google et Microsoft (ADR-003). La base part chez Neon, gratuite et
serverless (ADR-004).

En février, l'API prend sa structure en couches, avec Prisma confiné aux repositories (ADR-005), et le premier
déploiement est conçu comme un terrain d'apprentissage : EC2, Terraform, Docker, ECR, GitHub Actions, en écartant
explicitement Jenkins, ALB, App Runner et Kubernetes (ADR-006). Les testeurs reçoivent l'app par Firebase
(ADR-007).

```
App RN ──HTTP──> API NestJS (EC2, docker run) ──> Neon (Londres)
                 └─ auth, users, ligues, pronostics, module live, synchro multi-sports
```

**Ce qui pilote les choix :** apprendre (AWS, Terraform « compétence demandée »), dépenser le moins possible.

## 2. Naissance du data-service (mars 2026)

Le direct et la synchronisation quittent l'API pour un service à part (ADR-008). Le premier essai combine trois
fournisseurs et quatre sports ; le lendemain, tout est réécrit sur AllSports pour trois sports (ADR-011). Pour ne
pas payer une seconde base, le data-service partage celle de l'API dans un schéma `ds` qu'il possède, et l'API le lit
directement (ADR-009). Une machine à états publie les événements de match sur Redis pub/sub ; BullMQ porte les tâches
périodiques (ADR-010). Prisma Migrate remplace Flyway (ADR-012).

```
App RN ──HTTP──> API ───────────────┐
   └──WS/SSE──> data-service ──────┤──> Neon : public (API) + ds (data-service)
                  │  BullMQ        │
                  └─ Redis pub/sub ─┘ fixture:<id>:events ──> API (calcul des points)
                  └─ AllSports (foot, basket, tennis)
```

**Tension qui apparaît :** deux services, mais une seule base et un seul Redis. Ils se déploient séparément sans être
indépendants (vocabulaire du livre : un même *quantum architectural*).

## 3. Le produit prend forme (mai 2026)

Rôles SUPERADMIN, ADMIN, USER (ADR-013). Tests d'intégration sur une vraie base PostgreSQL, jamais de Prisma simulé
(ADR-014). Pour réduire la facture AllSports, l'interrogation du fournisseur suit la présence des joueurs (ADR-015 :
−82 % d'appels). Le barème devient un catalogue de 64 règles en base avec un pipeline ordonné et des surcharges par
ligue (ADR-016). Les détails de match passent en JSONB (ADR-017).

**Ce qui pilote les choix :** le coût du fournisseur, et la richesse fonctionnelle (multi-sports, statistiques).

## 4. Le pivot gratuit (juin 2026)

AllSports n'est gratuit que 15 jours. Décision radicale : football-data.org gratuit, **football seul**, suppression de
tout ce qui n'a plus de données (compositions, temps forts, statistiques, buteurs), base vidée, 28 tickets rendus
obsolètes (ADR-018). Conséquences en chaîne : les détails JSONB disparaissent (ADR-017 déprécié), le mode veille perd
son objet et est retiré une semaine plus tard (ADR-015 déprécié). Les cotes viennent d'un second fournisseur gratuit,
appariées une fois à l'ingestion (ADR-019). Les points provisoires sont calculés en direct à chaque but (ADR-020).

**Leçon :** le découpage d'ADR-008 a contenu le changement dans le data-service, mais pas les fonctionnalités, ni le
stockage (ADR-017), ni le barème (ADR-016), qui dépendaient tous de ce que le fournisseur savait faire.

## 5. Premiers pas en production et incidents de schéma (fin juin, juillet 2026)

Le data-service est déployé en juin avec `db push --accept-data-loss` au démarrage (ADR-012). Le pooler de Neon
masque des changements de schéma : le data-service passe en connexion directe (ADR-021). En juillet, le quota gratuit
de Neon est épuisé (US-092). Aucun commit ensuite jusqu'au 2026-12-01 ; la reconstruction AWS commence fin novembre.

## 6. Reconstruction et mise en production (novembre et décembre 2026)

L'ancien compte AWS est fermé : instance, IP et images perdues. Terraform permet de tout reconstruire dans un nouveau
compte (ADR-006, justifié a posteriori). Avant de redémarrer, `db push` est banni au profit de migrations versionnées,
avec un ordre data-service puis API (ADR-022). Les saisons sont créées automatiquement (ADR-023), les emails vérifiés
par code (ADR-024).

La production devient une pile docker compose derrière Caddy en HTTPS (ADR-025), l'app est publiée sur Google Play
(ADR-026). En une journée, le web Next.js arrive comme BFF qui garde les jetons côté serveur (ADR-027), avec des libs
partagées entre web et mobile (ADR-028) et Vitest comme outil de test cible (ADR-029).

```
Navigateur ──HTTPS──┐                         ┌──> web (Next.js BFF) ──> api ──┐
App Android ─HTTPS──┼──> Caddy (EC2 t3.small) ┼──> api ────────────────────────┼──> Neon : public + ds
WS direct ──────────┘                         └──> data-service ───────────────┘
                                                   │  └─> football-data.org, The Odds API
                                                   └─ Redis : pub/sub, BullMQ, sessions web
```

## Chaînes de remplacement

| Sujet | Évolution |
|---|---|
| Schéma de base | Flyway (ADR-002) → Prisma Migrate + `db push` au démarrage (ADR-012) → `migrate deploy` versionné (ADR-022) |
| Fournisseur | SportDevs + AllSports + API-Sports (1 jour) → AllSports 3 sports (ADR-011) → football-data.org football seul (ADR-018) |
| Distribution Android | Firebase App Distribution (ADR-007) → Google Play AAB (ADR-026) |
| Proxy | Nginx prévu (ADR-006), jamais installé → Caddy (ADR-025) |
| Rythme du direct | Selon la présence (ADR-015) → interrogation continue des compétitions à ±2 h (ADR-018) |
| Base | Neon, puis RDS prévu en phase 2 (ADR-004) → toujours Neon |

## Fils rouges pour la formation

1. **Le coût a décidé plus que la technique** : Neon gratuit, offre gratuite du fournisseur, mode veille, instance
   unique. Le livre insiste : une décision vaut pour un contexte ; ici, le contexte est un budget proche de zéro.
2. **La donnée externe façonne l'architecture** : changer de fournisseur a supprimé des fonctionnalités, un format de
   stockage et une partie du barème.
3. **Le couplage par la base** (ADR-009) est le compromis le plus structurant et le moins documenté : il impose
   l'ordre des migrations, le miroir du schéma dans l'API, et il a contribué à BUG-025.
4. **Les décisions d'exploitation arrivent par les incidents** : `db push` banni après une suppression de table,
   connexion directe après un faux « déjà synchronisé », Caddy après la fermeture du compte.
5. **Les vestiges restent** : Flyway, signal de présence, plugin Firebase (registre de dette).
