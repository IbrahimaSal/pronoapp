# Architecture de MatchFlair (PronoApp)

Documents vivants de l'architecture réelle du projet. Ils servent aussi de terrain d'application à la formation
*Software Architecture: The Hard Parts* (`docs/learning/`).

| Document | Rôle | Répond à |
|---|---|---|
| [HISTORY.md](./HISTORY.md) | Histoire de l'architecture, d'octobre 2025 à aujourd'hui | Comment en est-on arrivé là ? |
| [ARCHITECTURE_OVERVIEW.md](./ARCHITECTURE_OVERVIEW.md) | Vue d'ensemble : composants, flux, données, déploiement | Comment le système est-il construit ? |
| [adr/](./adr/README.md) | Architecture Decision Records | Pourquoi ce choix, et avec quelles conséquences ? |
| [ARCHITECTURE_DEBT_REGISTER.md](./ARCHITECTURE_DEBT_REGISTER.md) | Dette architecturale constatée | Quels compromis coûtent aujourd'hui, et que faire ? |
| [QUALITY_ATTRIBUTES.md](./QUALITY_ATTRIBUTES.md) | Attributs de qualité et objectifs | Qu'attend-on du système, et comment le vérifier ? |
| [REVIEW_LOG.md](./REVIEW_LOG.md) | Journal des revues d'architecture | Quand a-t-on regardé, quoi, et qu'a-t-on trouvé ? |

## Règles

- **ADR et dette sont distincts** : un ADR explique pourquoi un choix a été fait ; le registre suit les conséquences
  problématiques constatées. Un ADR peut accepter un compromis ; la dette naît quand ce compromis coûte réellement.
- **Rien n'est accepté sans l'utilisateur** : Claude propose (statut `Proposé`), l'utilisateur accepte.
- **Rien n'est inventé** : chaque constat cite sa preuve (fichier, ticket, mesure, incident). Une hypothèse reste dans
  « Éléments à investiguer ».
- **L'historique est conservé** : une décision remplacée passe en `Remplacé par ADR-NNN`, elle n'est pas effacée.

## Skills associés

| Skill | Usage |
|---|---|
| `/decision-archi` | Instruire une décision : cadrage, options, compromis, risques, conditions de réévaluation |
| `/adr` | Rédiger, faire évoluer ou remplacer un ADR |
| `/revue-archi` | Revue périodique : ADR toujours valides, dette, écarts entre code et documentation |
| `/formation-archi` | Étude d'un chapitre du livre, appliquée à MatchFlair |
