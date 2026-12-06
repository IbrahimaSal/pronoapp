# /fin-sprint — Clôture d'un sprint

Bilan du sprint en cours, revues d'architecture et de modèles, ouverture du sprint suivant. Ne modifie pas le code.

**Usage** : `/fin-sprint` (sprint en cours dans `docs/sprints/`).

## Workflow

1. **Lire** le fichier du sprint en cours (`docs/sprints/SPRINT-NN.md`) : dates, objectif, tickets engagés.
2. **Bilan des tickets** : pour chaque ticket engagé, statut réel (`docs/us/<TICKET>.md`) ; tickets terminés, en
   cours, non commencés ; tickets ajoutés en cours de sprint. Commits de la période :
   `git log --oneline --since=<début> --until=<fin>`.
3. **Mises en production** de la période (sections « Mise en production » des tickets) et incidents.
4. **Revue de performance mono-utilisateur** (principe premier, `docs/specs-fonctionnelles.md` § 1.1) : sur les
   parcours des tests de bout en bout, relever et comparer au sprint précédent les mesures et seuils de
   `docs/architecture/QUALITY_ATTRIBUTES.md` (ligne Performance) : temps d'affichage et de réaction des écrans,
   durée des appels API, nombre de requêtes SQL par appel (N+1), appels réseau superflus. Hors périmètre : la montée
   en charge ; le polling, choix par défaut. Toute régression ou requête non optimisée → ticket proposé, avec la
   mesure en preuve. Mesure impossible (outil absent) → le dire, ne rien estimer.
5. **`/revue-archi`** sur la période du sprint.
6. **`/revue-modeles`**.
7. **Coût** de la période : `python3 scripts/ia/couts-claude.py --depuis <début>` (fil principal, sous-agents).
8. **Décisions de l'utilisateur** : propositions des trois revues, tickets reportés, objectif du sprint suivant.
9. **Écrire** le bilan dans `SPRINT-NN.md` (section « Bilan »), puis créer `SPRINT-NN+1.md` (dates, objectif,
   tickets engagés choisis par l'utilisateur) et mettre à jour `docs/sprints/README.md`.

## Hors scope

Ne committe pas (`/commit`). Ne démarre aucun ticket.

## Démarrage

`$ARGUMENTS`
