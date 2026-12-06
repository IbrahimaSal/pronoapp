# ADR-016 — Moteur de points configurable : catalogue de règles en base et pipeline ordonné

- **Statut :** Accepté (rétroactif — documenté dans `docs/v2/pronoapp-scoring-v2-admin.md`)
- **Date :** 2026-05-25 (`1156de4`, US-007), pipeline le 2026-05-29 (`45d45dd`, US-008)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-013, ADR-019, ADR-020

## Contexte

Les ligues doivent pouvoir jouer avec des barèmes différents (score exact, bon vainqueur, bonus, malus), réglables
sans déploiement.

## Décision

- Chaque règle est une ligne en base (`scoring_rules`) : catégorie, évaluateur (code qui la calcule), points par
  défaut, bornes, saisie requise ou non.
- Cinq catégories, appliquées dans un ordre fixe : `BASE` → `BONUS_MATCH` → `MULTIPLIER` (cote figée à la
  soumission) → `BONUS_META` (série, early bird, journée complète) → `PENALTY`, puis plancher.
- Surcharges par ligue (`league_rules`) avec des préréglages à la création ; paramètres globaux (`global_settings`)
  réglés par le SUPERADMIN.
- Détail du calcul conservé par règle (breakdown) pour l'affichage « détail des points ».

## Options (reconstitution)

| Option | Raison de l'écart (à confirmer) |
|---|---|
| Barème codé en dur | Aucune personnalisation par ligue |
| Règles libres (moteur de règles générique, DSL) | Complexité et risques de saisie hors de portée |

## Conséquences

- **Positives :** barèmes différents par ligue sans code ; détail explicable au joueur.
- **Négatives constatées :** l'ordre du pipeline change le résultat sans erreur visible ; le seed écrasait les réglages
  du SUPERADMIN à chaque démarrage (BUG-032) ; les règles d'une ligue ne se verrouillaient pas au premier pronostic
  (BUG-030) ; les évaluateurs n'étaient pas réellement testés avant US-112. Après ADR-018, une partie du catalogue
  (buteurs, cartons) n'a plus de données.

## Vérification (fitness functions)

- Tests réels des évaluateurs (US-112) ; idempotence du calcul (ADR-010).

## Références

`docs/v2/pronoapp-scoring-v2-admin.md`, US-007, US-008, US-015, US-016, US-040, US-112, BUG-030, BUG-032.
