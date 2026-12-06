# /revue-archi — Revue périodique d'architecture

Bilan fondé sur les changements réels d'une période : décisions prises, ADR encore valides, dette, écarts entre code
et documentation, risques de performance et de sécurité. Équivalent solo d'une clôture de sprint. Ne modifie pas le
code.

**Usage** : `/revue-archi` (depuis la dernière revue du journal), `/revue-archi <commit>..<commit>` ou
`/revue-archi <date>`.

## Phase 1 — Périmètre et faits

1. Base de comparaison : dernière ligne de `docs/architecture/REVIEW_LOG.md`, sinon demander.
2. `git log --oneline <base>..HEAD`, tickets livrés (`docs/us/backlog.md`), migrations (`*/prisma/migrations/`),
   changements de contrat (`libs/shared/types`, DTO), de déploiement (`deploy/`, `infra/`, `.github/workflows/`).
3. Incidents et mises en production : sections « Mise en production » des tickets de la période.
4. Séparer faits vérifiés, déclarations et hypothèses.

## Phase 2 — Analyses

Lancer seulement celles que le périmètre justifie.

| Analyse | Questions | Sources |
|---|---|---|
| **ADR** | Une décision structurante a-t-elle été prise sans ADR ? Un ADR est-il contredit, obsolète, à remplacer ? Les fitness functions annoncées existent-elles ? | `docs/architecture/adr/`, diff |
| **Dette** | Nouvelles dettes avec preuve ? Dettes résolues (critère de clôture satisfait) ? Éléments à investiguer devenus vérifiables ? | `ARCHITECTURE_DEBT_REGISTER.md`, tickets |
| **Écarts** | `ARCHITECTURE_OVERVIEW.md` décrit-il encore le système ? `CLAUDE.md` et skills à jour ? | code, docs |
| **Qualité** | Attributs de qualité dégradés ou améliorés ? Mesures disponibles ? | `QUALITY_ATTRIBUTES.md`, logs, tickets |
| **Sécurité** | Surfaces touchées : auth, rôles, sessions, routes admin, secrets | `/security-review` si le diff s'y prête |
| **Tests** | Parcours critiques sans test ? Tests affaiblis ou désactivés ? | diff des `*.spec.ts`, suites Playwright |

Ne jamais annoncer une régression de performance sans mesure ; proposer un protocole de mesure à la place.

## Phase 3 — Consolidation

Dédoublonner, vérifier chaque preuve, prioriser (impact, probabilité, effort), isoler ce qui demande un arbitrage.

## Phase 4 — Décisions de l'utilisateur

Présenter et faire valider : ADR à créer, accepter ou remplacer ; dettes à inscrire ou clore ; tickets à créer.
Rien n'est inscrit comme accepté sans réponse explicite.

## Phase 5 — Livrables

- `docs/architecture/reviews/AAAA-MM-JJ-revue.md` (modèle de `REVIEW_LOG.md`) : périmètre, faits, constats (preuve,
  confiance, impact, recommandation), décisions, actions, limites.
- Une ligne dans `REVIEW_LOG.md`.
- Mises à jour validées : registre de dette, `QUALITY_ATTRIBUTES.md` (colonne « Constat actuel »), vue d'ensemble.
- ADR approuvés via `/adr`.

## Contrôle final

- Chaque constat important a une preuve ou est qualifié d'hypothèse.
- Aucune recommandation présentée comme décision prise.
- Analyses impossibles faute de données : listées.

## Démarrage

`$ARGUMENTS`
