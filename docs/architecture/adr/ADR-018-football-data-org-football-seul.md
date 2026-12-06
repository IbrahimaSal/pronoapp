# ADR-018 — football-data.org gratuit, football seul, derrière un adaptateur

- **Statut :** Accepté (rétroactif — documenté dans US-051, US-052, US-053 et `/sport-expert`)
- **Date :** 2026-06-23 (décision), 2026-06-24 (`f1575c5`, `053ea2c`)
- **Décideurs :** utilisateur
- **Décisions liées :** remplace ADR-011 ; déprécie ADR-015 et ADR-017

## Contexte

AllSports n'était gratuit que 15 jours (`/sport-expert`, historique des fournisseurs). Il fallait un fournisseur sans
coût pour la V1.

## Décision

- football-data.org v4, plan gratuit : 12 compétitions, 10 requêtes par minute.
- Périmètre V1 réduit au football ; basket et tennis retirés ; fonctionnalités sans données en gratuit supprimées
  (compositions, temps forts, statistiques, buteurs, cartons) ; base vidée après sauvegarde manuelle.
- Adaptateur réintroduit (`football.adapter.ts`) pour pouvoir changer de fournisseur ou revenir à plusieurs sports.
- Compétitions ajoutées à la main par le SUPERADMIN ; une ligne de compétition par saison (`season_year`, ADR-023).
- Direct : interroger seulement les compétitions qui ont un match en cours ou prévu à ±2 h.
- Démarrage : rattrapage, synchronisation du jour, puis calendrier à J+45.

## Options

| Option | Verdict |
|---|---|
| Rester sur AllSports (payant) | Écarté : coût |
| **football-data.org gratuit, football seul** | Retenu |
| Fournisseur payant multi-sports | Différé (V2) |

## Conséquences

- **Positives :** coût fournisseur nul ; changement contenu dans le data-service (ADR-008).
- **Négatives constatées :** 28 tickets rendus obsolètes (US-051) ; `429` fréquents au démarrage, qui allongent le
  démarrage du data-service (DETTE-001) ; horaires provisoires (`SCHEDULED`) jamais mis à jour avant BUG-034 et
  US-113 ; pas de cotes, d'où ADR-019.

## Conditions de réévaluation

- Retour d'un second sport, besoin de statistiques détaillées, ou quota gratuit insuffisant.

## Références

US-051, US-052, US-053, `.claude/commands/sport-expert.md`, `.claude/commands/football-expert.md`, BUG-034, US-113.
