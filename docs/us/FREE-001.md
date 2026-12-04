# FREE-001 — Rotation des identifiants exposés dans l'historique git

**Priorité** : P0 — bloquant avant toute publication
**Module(s)** : comptes externes (Google Cloud, Entra ID, SMTP, fournisseur de données), `api/.env`
**Statut** : 🔵 À faire
**Dépend de** : —
**Story points** : 2
**Source** : plan d'action freelance (`dc/PLAN_ACTION_PROJETS.md`)

> En tant que propriétaire du dépôt, je veux que tous les identifiants présents dans l'historique git soient révoqués et remplacés, afin que la publication du dépôt ne constitue pas une fuite.

---

## Constat (audit du 11 novembre 2026)

`.env` et `api/.env` ont été commités le 15 novembre 2025 (`5c2281d`) et le 13 décembre 2025 (`06fe588`),
puis retirés du suivi le 11 février 2026 (`9f1d0ed`, « CI/CD: add deploy pipelines and remove tracked .env files »).
Ils ne sont plus dans `main`, mais ils restent récupérables dans l'historique par `git show 06fe588:.env`.

Le dépôt est privé aujourd'hui, donc l'exposition est limitée. Elle devient totale à la seconde où le
dépôt passe en public, et GitHub déclenchera une alerte de secret scanning.

## Identifiants à rotater

| Variable | Où | Remarque |
|---|---|---|
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | `api/.env`, secrets de déploiement | Régénérer : `openssl rand -base64 64`. Invalide les sessions en cours, sans conséquence en l'état |
| `GOOGLE_CLIENT_SECRET` | Google Cloud Console | Régénérer le secret du client OAuth, puis mettre à jour EC2 et les secrets GitHub |
| `MICROSOFT_CLIENT_SECRET` | Entra ID | Créer un nouveau secret client, supprimer l'ancien |
| `SMTP_PASSWORD` | Fournisseur de messagerie | Le plus sensible : un relais mail compromis sert à envoyer du spam en ton nom |
| `SPORTS_API_KEY` | Fournisseur de données | La clé historisée est celle de l'ancien fournisseur. Révoquer même si elle n'est plus utilisée |
| `DB_PASSWORD`, `FLYWAY_PASSWORD` | PostgreSQL | L'hôte historisé était `localhost`, donc l'exposition est faible. À changer si le mot de passe est réutilisé ailleurs |
| `APPLE_KEY_ID` | — | Identifiant, pas un secret. Vérifier en revanche que le fichier `.p8` associé n'a jamais été commité |

## Ordre impératif

1. Rotater, **pendant que le dépôt est encore privé**.
2. Mettre à jour les secrets GitHub Actions et le `.env` de l'instance EC2.
3. Vérifier que l'API et l'authentification fonctionnent toujours.
4. Seulement ensuite, purger l'historique ([FREE-002](./FREE-002.md)) et publier.

Une rotation faite après la publication arrive trop tard : les valeurs auront été indexées.

## Critères d'acceptation

- [ ] Les 7 identifiants ci-dessus sont régénérés ou révoqués côté fournisseur
- [ ] Les secrets GitHub Actions concernés sont mis à jour
- [ ] Le `.env` de l'instance EC2 est mis à jour et le conteneur redémarré
- [ ] Connexion email, connexion Google et connexion Microsoft sont retestées et fonctionnelles
- [ ] L'envoi de mail est retesté
- [ ] Les anciennes valeurs ne fonctionnent plus (vérification explicite sur au moins un secret)
