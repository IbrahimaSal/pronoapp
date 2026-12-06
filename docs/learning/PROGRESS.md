# Progression de la formation

## Référence

Livre : *Software Architecture: The Hard Parts* — Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani.

Source principale : PDF de l'utilisateur, **hors dépôt** (droits d'auteur). Chemin à donner à `/formation-archi` ;
s'il est copié dans `docs/learning/source/`, ce dossier est ignoré par git.

Fil rouge : **MatchFlair** (ce dépôt), architecture réelle dans `docs/architecture/`. Les cas d'école du livre
(Sysops Squad) et les exercices génériques restent utilisés quand ils éclairent mieux une notion.

## Statut des chapitres

| Chapitre | Titre | Statut | Commentaire |
|---|---|---|---|
| 1 | What Happens When There Are No “Best Practices”? | Étudié — validation à confirmer | Concepts expliqués, exercices et cas de décision proposés. |
| 2 | Discerning Coupling in Software Architecture | Non commencé | Attendre la validation explicite du chapitre 1. |

## Chapitre 1 — acquis abordés

- caractère contextuel des décisions architecturales ;
- absence de best practices universelles ;
- données opérationnelles et analytiques ;
- ADR ;
- Architecture Fitness Functions ;
- architecture versus design ;
- vocabulaire de base : service, coupling, component, synchronous/asynchronous communication, orchestration/choreography, atomicity, contract ;
- cas Sysops Squad ;
- application à MatchFlair (correspondances dans `CHAPTER_01_SUMMARY.md` § 4).

**Attention :** « abordé » ne signifie pas automatiquement « maîtrisé ». Évaluer à partir des réponses et justifications de l'utilisateur.

## Travail en attente

1. **Cas de décision du pack** (exercice générique, conservé) :
   - équipe de 5 développeurs, environ 300 commandes par jour, évolution progressive, budget limité ;
   - la direction veut immédiatement 12 microservices, Kafka et Kubernetes.
   Le choix « monolithe modulaire » a été sélectionné sans justification. Demander le raisonnement, le challenger,
   examiner les hypothèses avant tout ADR.
2. **Application à MatchFlair** : donner les motivations des ADR-001, 002, 003 et 005 (`docs/architecture/adr/`),
   les défendre avec la grille du chapitre, puis décider de leur acceptation.

## Règle de validation

Un chapitre ne passe à « Validé » qu'après :
- exercices et questions traités ;
- incompréhensions importantes clarifiées ;
- capacité à justifier les choix ;
- validation explicite de l'utilisateur.

## Historique des séances

| Date | Chapitre | Travail réalisé | Points à revoir |
|---|---|---|---|
| Avant 2026-12-06 | 1 | Étude approfondie et proposition de cas de décision (hors dépôt) | Justification du monolithe modulaire, mini-évaluation à confirmer |
| 2026-12-06 | 1 | Import du pack dans le dépôt ; fil rouge MatchFlair ; ADR rétroactifs et registre de dette créés | Motivations des ADR proposés |
