# ADR-003 — Authentification : JWT d'accès et de renouvellement, OAuth par `idToken`

- **Statut :** Accepté (rétroactif — documenté dans `docs/specs-techniques-api.md` § 2)
- **Date :** décembre 2025 (Google `8714ea2` le 2025-12-17, Microsoft `7a25eac` le 2025-12-20)
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-024 (email vérifié), ADR-027 (le web garde les jetons côté serveur)

## Contexte

Une app mobile native doit identifier le joueur auprès de l'API, avec email et mot de passe et avec Google et
Microsoft.

## Décision

- Paire de jetons : jeton d'accès JWT de courte durée, jeton de renouvellement de 7 jours persisté en base
  (`refresh_tokens`) et remplacé à chaque renouvellement (l'ancien est supprimé).
- Mots de passe hachés par bcrypt.
- Google et Microsoft : le SDK mobile obtient un `idToken` du fournisseur ; l'API le vérifie et crée ou relie le compte
  (`user_providers`). Pas de flux de redirection OAuth côté serveur.
- Garde JWT global (Passport), routes publiques marquées `@Public()`.

## Options (reconstitution)

| Option | Raison de l'écart (à confirmer) |
|---|---|
| Sessions serveur avec cookie | Moins naturel pour une app native |
| Flux OAuth complet côté serveur (redirections) | Plus de configuration ; les SDK natifs fournissent déjà un `idToken` |
| Fournisseur d'identité externe (Cognito, Auth0, Firebase Auth) | Dépendance et coût ; contrôle moindre |

## Évolution

- 2026-07-01 (`b9ec4c4`, `f490fc2`) : durée du jeton d'accès portée de 15 min à 2 h ; le mobile renouvelle de façon
  proactive (moins de 60 s avant expiration) et réactive (sur 401), un seul renouvellement à la fois.
- 2026-12-01 : comptes email inactifs tant que l'adresse n'est pas vérifiée (ADR-024).
- 2026-12-04 : le web ne reçoit jamais les jetons (ADR-027).

## Conséquences

- **Positives :** API sans état pour l'accès ; révocation possible au renouvellement.
- **Négatives :** un jeton d'accès de 2 h reste valable après déconnexion ou changement de rôle ; aucune limite de
  débit sur les routes d'authentification (US-082).

## Conditions de réévaluation

- Rôles ou bannissements qui doivent prendre effet immédiatement ; abus constaté sur les routes publiques.

## Références

`api/src/modules/auth/`, `docs/specs-techniques-api.md` § 2, US-080, US-081, US-082.
