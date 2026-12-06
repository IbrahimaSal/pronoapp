# ADR-004 — Base PostgreSQL managée chez Neon

- **Statut :** Accepté (rétroactif — documenté dans `ROADMAP.md`, commit `922f589`)
- **Date :** 2025-12-26 (`9be50dc`, « neon 1 ») ; stratégie écrite le 2026-02-08
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-006, ADR-009, ADR-021

## Contexte

Il faut une base PostgreSQL hébergée avant tout déploiement, avec un budget minimal.

## Décision

PostgreSQL serverless chez Neon (Londres, `eu-west-2`), plan gratuit. Raisons écrites dans la ROADMAP : « setup
rapide, tier gratuit généreux, serverless (économies) ». Migration vers AWS RDS prévue en phase 2 (« quand les bases
AWS sont maîtrisées, infrastructure 100 % AWS »).

## Options

| Option | Verdict à l'époque |
|---|---|
| **Neon (gratuit, serverless)** | Retenue |
| AWS RDS | Différée à la phase 2, jamais faite |
| PostgreSQL dans un conteneur sur l'EC2 | Non mentionnée |

## Conséquences constatées

- Base à Londres, application à Paris (`eu-west-3`) : chaque requête traverse la Manche.
- Mise en veille du calcul après inactivité, réveil de 1 à 3 s (rapport de coûts du 2026-05-23).
- Quota gratuit de 100 CU-heures épuisé en juillet 2026 : base inaccessible jusqu'au mois suivant (US-092, DETTE-006).
- Le pooler PgBouncer pose problème pour les changements de schéma (ADR-021).
- Branche `production` archivée automatiquement après inactivité (août 2026), désarchivée le 2026-12-02.
- La phase 2 (RDS) n'a jamais eu lieu.

## Conditions de réévaluation

- Quota de calcul de nouveau dépassé en production ; besoin d'une base dans la même région que l'application.

## Références

`ROADMAP.md` (commit `922f589`), `~/Desktop/claude/couts-infra-pronoapp-2026-05-23.html`, US-088, US-092.
