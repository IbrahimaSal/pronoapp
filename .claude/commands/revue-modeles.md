# /revue-modeles — Revue des choix de modèle

Évalue les décisions de routage depuis la dernière revue et fait évoluer la politique
`docs/ia/routage-modeles.md`. Ne modifie pas le code.

**Quand** : à la fin de chaque sprint (appelé par `/fin-sprint`), ou dès que 5 nouveaux ADR existent depuis la
dernière revue (`/adr` le signale). **Usage** : `/revue-modeles`.

## Workflow

1. **Données**
   - Journal de `docs/ia/routage-modeles.md` depuis la dernière revue.
   - Coûts : `python3 scripts/ia/couts-claude.py --depuis <date de la dernière revue> --par-regle --sous-agents`.
   - Coût du fil principal sur la même période (même commande), pour situer la part déléguée.
   - Signaux de raté : bugs ouverts depuis sur du code passé en revue R5 (`docs/us/BUG-*.md`, champ « Module(s) »),
     scénarios modifiés par l'utilisateur après R4.
2. **Par règle** : nombre d'usages, coût moyen, taux `ok` / `retouché` / `escaladé` / `raté`, résultats des
   explorations `↓`.
3. **Propositions** (une par règle concernée, avec les chiffres) :
   - **descendre d'un cran** si au moins 5 usages, aucun `raté`, au plus 1 `retouché`, et des explorations `↓` `ok` ;
   - **monter d'un cran** si 2 `escaladé` ou plus, ou 1 `raté` avec impact ;
   - **créer une règle** si R7 a servi 3 fois ou plus pour un même type de tâche ;
   - **déléguer plus** si le fil principal a lu de gros volumes qu'un sous-agent aurait résumés (sessions les plus
     chères, gros résultats d'outils).
   Pas de changement sans données suffisantes : le dire.
4. **Décision de l'utilisateur** : il valide, refuse ou ajuste chaque proposition.
5. **Mise à jour** : nouvelle version de la politique (table des règles, ligne dans « Historique de la politique »
   avec les preuves), date de dernière revue et prochaine échéance en tête du fichier. Si une règle change de façon
   structurante, proposer un ADR qui remplace ou complète ADR-030 (`/adr`).

## Règles

- Ne jamais présenter un modèle moins cher comme suffisant sans mesure (`ok` répétés ou exploration).
- Un `raté` pèse plus qu'une économie : la revue et le code (R5, R6) ne descendent qu'avec des preuves solides.
- Les chiffres de coût sont en équivalent API ; sur un abonnement, ils représentent une part du quota.

## Démarrage

`$ARGUMENTS`
