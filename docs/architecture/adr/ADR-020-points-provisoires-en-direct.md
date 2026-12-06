# ADR-020 — Points provisoires calculés et persistés pendant le match

- **Statut :** Accepté (rétroactif — documenté dans US-068)
- **Date :** 2026-06-26 (`e11bf91`)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-010, ADR-016

## Contexte

Les points n'étaient calculés qu'à `MATCH_FINISHED` : pendant le match, le joueur ne voyait pas ce que valait son
pronostic.

## Décision

À chaque `SCORE_UPDATE` reçu par l'API (canal existant d'ADR-010), un cas d'utilisation dédié recalcule les points
comme si le match finissait maintenant et les écrit dans `predictions.points_live`, sans toucher `points_earned` ni
le statut de notation ni les badges. À `MATCH_FINISHED`, le calcul définitif remplace et `points_live` repasse à
`null`.

## Options (reconstitution)

| Option | Raison de l'écart |
|---|---|
| Calcul côté client | Logique de points dupliquée dans le mobile et le web |
| Calcul à la lecture | Coût à chaque affichage de classement |

## Conséquences

- **Positives :** classement en direct possible ; une seule logique de calcul.
- **Négatives :** une écriture par pronostic à chaque but ; dépend de la livraison au plus une fois d'ADR-010.

## Références

US-068, migration `20260626000000_add_points_live_to_predictions`.
