# /adr — Rédiger ou faire évoluer un ADR

Consigne une décision d'architecture dans `docs/architecture/adr/`. Pour instruire une décision encore ouverte
(options, compromis), passer d'abord par `/decision-archi`.

**Usage** : `/adr <sujet>` (nouveau), `/adr ADR-NNN accepter|rejeter|remplacer|déprécier`, `/adr` (dialogue).

## Quand un ADR se justifie

Oui si la décision est structurante, durable, transversale ou coûteuse à inverser : découpage en services, propriété
des données, mode de communication, contrat entre composants, sécurité, hébergement et déploiement, choix
technologique qui engage plusieurs modules.

Non pour un détail local (nom, refactoring interne, choix de bibliothèque sans effet hors du module). Le dire, et
proposer une note dans le ticket à la place.

## Workflow

1. **Lire** `docs/architecture/adr/README.md` (index, conventions) et les ADR liés au sujet ; `ARCHITECTURE_OVERVIEW.md`
   si le sujet touche la structure.
2. **Établir les faits dans le code** : chemins, configurations, tickets. Chaque fait de la section Contexte cite sa
   source. Une motivation non écrite nulle part est marquée « à confirmer » et demandée à l'utilisateur.
3. **Rédiger** depuis `ADR_TEMPLATE.md`, numéro suivant, nom `ADR-NNN-titre-court.md`, statut `Proposé`.
   - Options : au moins deux réelles, dont celle qu'on écarte le plus volontiers ; pas d'homme de paille.
   - Conséquences négatives et compromis : obligatoires. Un ADR sans inconvénient est incomplet.
   - Fitness functions : règle vérifiable (test, lint, métrique) ou « Aucune », assumée.
   - Conditions de réévaluation : événements ou seuils observables.
4. **Mettre à jour** l'index du `README.md` et, si la décision crée un coût constaté, une entrée dans
   `ARCHITECTURE_DEBT_REGISTER.md` (preuve obligatoire, sinon « Éléments à investiguer »).
5. **Présenter** l'ADR en 5 lignes et demander la décision à l'utilisateur.
6. **Déclencheur de revue des modèles** : si 5 ADR ou plus ont été créés depuis la dernière revue
   (`docs/ia/routage-modeles.md`, en tête), proposer `/revue-modeles`.

## Évolutions

| Action | Effet |
|---|---|
| Accepter | Seulement sur demande explicite de l'utilisateur : statut `Accepté`, date de la décision |
| Rejeter | Statut `Rejeté`, raison en une ligne ; le fichier reste |
| Remplacer | Nouvel ADR ; l'ancien passe en `Remplacé par ADR-NNN` et le nouveau cite l'ancien |
| Déprécier | Statut `Déprécié` et raison ; pas de successeur |

Un ADR `Accepté` n'est jamais réécrit sur le fond. Corrections de forme et ajout de références seulement.

## Règles

- Ne jamais marquer `Accepté` de sa propre initiative.
- Ne pas inventer de motivation, de chiffre ou de contrainte.
- Distinguer **fait** (preuve), **hypothèse** (à vérifier) et **analyse** (raisonnement de Claude).
- Vocabulaire du livre bienvenu (couplage, quantum, chorégraphie…) quand il éclaire, défini à la première occurrence.

## Démarrage

`$ARGUMENTS`
