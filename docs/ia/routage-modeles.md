# Routage des modèles — politique et journal

> **Version de la politique :** v1 (2026-12-06, [ADR-030](../architecture/adr/ADR-030-routage-des-modeles-des-sous-agents.md))
> **Dernière revue :** aucune. Prochaine : fin du sprint 1 ([docs/sprints/](../sprints/README.md)) ou 5 nouveaux ADR
> après ADR-030, au premier des deux.

Claude choisit seul le modèle de chaque sous-agent, sans demander à l'utilisateur. Le modèle du fil principal reste
un réglage de l'utilisateur (`/model`) : Claude ne le change pas et ne demande pas de le changer. Le levier est donc
ce qu'on délègue, et à quel modèle.

## Règles (v1, point de départ « mixte selon le risque »)

| Règle | Tâche déléguée | Modèle | Effort | Raison |
|---|---|---|---|---|
| R1 | Lire une page ou une documentation externe | haiku | low | Lecture, coût mesuré 0,04 $ par lecture |
| R2 | Chercher et cartographier dans le dépôt (Explore) | sonnet | low | Lecture, peu de jugement |
| R3 | Extraire ou synthétiser de gros volumes : logs, historique git, transcriptions, inventaires | sonnet | low | Mécanique, gros contexte |
| R4 | Concevoir les tests d'acceptation (`test-designer`) | sonnet ; **opus** si le ticket touche points, authentification, rôles, sécurité ou est CRITIQUE | défaut | Jugement modéré, sauf tickets à risque |
| R5 | Revue indépendante d'un diff (`code-reviewer`) | opus | défaut | Un bug manqué coûte plus que la revue |
| R6 | Code écrit par un sous-agent | opus | défaut | Qualité du code livré |
| R7 | Tout autre cas | opus | défaut | Prudence tant qu'il n'y a pas de données ; créer une règle si le cas revient |

Hors contrôle : les agents lancés à l'intérieur de skills intégrés (`/simplify`, `/code-review`) gardent le modèle
choisi par ces skills.

## Application (par Claude, à chaque délégation)

1. **Faut-il déléguer ?** Oui si la tâche lit beaucoup pour rendre peu (le fil principal relirait ce volume à chaque
   tour), ou si l'indépendance compte (R4, R5). Non pour une lecture courte ou une décision qui revient à
   l'utilisateur.
2. **Choisir la règle**, passer `model` (et `effort` si la règle le fixe) à l'outil Agent, et commencer la
   description par l'étiquette : `[R2] Cartographier le module scoring`.
3. **Escalade** : si le résultat ne suffit pas, relancer un cran au-dessus (haiku → sonnet → opus), étiquette
   `[R2↑]`. Jamais plus d'une escalade sans le noter.
4. **Exploration** (pour apprendre si une règle est trop prudente) : pour R1 à R4 seulement, quand la règle compte
   au moins 5 usages `ok` d'affilée, une délégation à faible risque sur 5 est faite un cran en dessous, étiquette
   `[R3↓]`. Jamais pour R5 et R6, ni sur un ticket critique.
5. **Noter le résultat** dans le journal ci-dessous, dans la même réponse que l'usage du résultat.

| Résultat | Sens |
|---|---|
| ok | Utilisé tel quel |
| retouché | Utilisable après complément par le fil principal |
| escaladé | Insuffisant, relancé un cran au-dessus (la relance a sa propre ligne) |
| raté | Problème découvert plus tard que la délégation aurait dû voir (ajouté a posteriori, avec la preuve) |

Le coût de chaque ligne se retrouve par l'étiquette : `python3 scripts/ia/couts-claude.py --par-regle --sous-agents`.

## Journal

| Date | Sprint | Ticket | Étiquette | Modèle | Résultat | Note |
|---|---|---|---|---|---|---|
| 2026-12-06 | 1 | US-087 | [R4] | opus | retouché | 33 scénarios + 18 questions ; 14 questions tranchées par lecture du dépôt, scénarios fusionnés à 27, commits vides remplacés par `workflow_dispatch` |
| 2026-12-06 | 1 | US-087 | [R1] | haiku | ok | 8 pages (OIDC Terraform 5.100, configure-aws-credentials v6, ssh-action v1.2.5, compose --wait, actionlint, concurrence, environnements) ; README tronqué signalé par l'agent |
| 2026-12-06 | 1 | US-087 | [R5] | opus | ok | 11 constats dont 2 BLOQUANTS confirmés (test sur base locale, délai de santé du data-service) que les tests locaux ne voyaient pas |
| 2026-12-06 | 1 | US-117 | [R4] | opus | retouché | 23 scénarios + 9 questions ; 16 retenus, 2 règles nouvelles laissées ouvertes (Q5, Q8) |
| 2026-12-06 | 1 | US-117 | [R5] | opus | ok | Aucun bloquant ; registre non mis à jour et e2e hors CI relevés, TA-8 renforcé |
| 2026-12-06 | 1 | US-119 | [R4] | sonnet | retouché | 27 scénarios + 13 questions ; 17 retenus, niveau INT allégé (Nest réel, services doublés), Q5 et Q7 laissés ouverts |
| 2026-12-06 | 1 | US-119 | [R5] | opus | ok | Aucun bloquant ; test de rejet non géré inopérant sous Jest et lignes de journal non testées relevés, corrigés |

## Historique de la politique

| Version | Date | Changement | Preuves |
|---|---|---|---|
| v1 | 2026-12-06 | Politique initiale « mixte selon le risque », choisie par l'utilisateur | Coûts mesurés sur 14 sessions (fil principal 598 $, sous-agents 47 $ en équivalent API) |
