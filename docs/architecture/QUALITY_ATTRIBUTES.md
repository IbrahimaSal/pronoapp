# Attributs de qualité — MatchFlair

Exigences non fonctionnelles à instruire. Ne pas inventer de seuils : un objectif chiffré a une source, une
justification et une méthode de mesure. Un seuil non validé par l'utilisateur reste une hypothèse.

| Attribut | Question à instruire | Objectif / seuil | Constat actuel (preuve) | Méthode de vérification |
|---|---|---|---|---|
| **Performance mono-utilisateur (principe premier)** | Un joueur attend-il, à un moment de son parcours ? Une requête est-elle superflue ou non optimisée ? | Propositions à valider : web, seuils « bons » des Core Web Vitals de Google (LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1) ; API, p95 côté serveur par route à fixer après une première mesure ; nombre de requêtes SQL par appel constant quel que soit le volume (pas de N+1) | Non mesuré (aucune mesure de référence au 2026-12-06) ; polling du fournisseur exclu par choix | Revue à chaque fin de sprint sur les parcours E2E : traces Playwright (web), durées des appels API, compte des requêtes Prisma par route ; mesure en situation par l'outil de type k6 en écriture |
| Exactitude du score | Un pronostic peut-il rester non noté ou mal noté ? | Aucun match terminé avec des pronostics `PENDING` (à valider) | Rattrapage au démarrage de l'API seulement (`match-finished.listener.ts`) | Requête de contrôle, tests des évaluateurs |
| Fraîcheur du direct | Quel délai entre un but et son affichage ? | À définir | Dépend de l'offre gratuite du fournisseur, `429` fréquents (BUG-034) | Horodatage fournisseur vs diffusion |
| Disponibilité du direct | Une interruption est-elle acceptable, et combien ? | À définir | Coupure d'environ 15 s à chaque redémarrage du data-service (mesuré 3 fois le 2026-12-06, US-119) ; 13 min avant US-119 (2026-12-05, US-113) | Supervision du healthcheck |
| Disponibilité de l'API | Pronostics possibles jusqu'au coup d'envoi ? | À définir | Instance unique (ADR-025) | Supervision, journal des incidents |
| Exactitude des horaires | L'heure affichée est-elle la vraie ? | Heure confirmée ou « Horaire à confirmer » | Corrigé par BUG-034 et US-113 | Contrôle par l'API publique après synchronisation |
| Sécurité | Quelles données et opérations sont sensibles ? | À définir | Jetons web côté serveur (ADR-027) ; routes admin du data-service sans auth (DETTE-003) | Revue `/security-review`, modèle de menaces |
| Coût | Budget mensuel d'infrastructure | 10 USD d'alerte AWS (budget configuré) | t3.small, Neon gratuit (quota 100 CU-h) | Facture AWS, tableau Neon |
| Maintenabilité | Quelles frontières doivent rester stables ? | À définir | Prisma isolé dans les repositories (règle) | Fitness functions (lint d'imports, tests d'architecture) |
| Observabilité | Comment diagnostiquer un pronostic non noté ? | À définir | Logs des conteneurs uniquement | Logs, métriques |

## Règle

Mettre à jour la colonne « Constat actuel » à chaque revue (`/revue-archi`) et lier les constats négatifs au registre
de dette.
