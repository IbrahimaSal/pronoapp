# /decision-archi — Instruire une décision d'architecture

Aide à prendre une décision d'architecture : clarifier le problème, comparer des options, rendre les compromis
explicites. Méthode générique : elle ne présume ni d'un style (monolithe, microservices), ni d'une technologie, ni
d'un fournisseur. Le contexte vient de l'invocation et du dépôt, jamais du skill.

**Usage** : `/decision-archi <question>` (ex. « file BullMQ ou pub/sub pour noter les pronostics ? »).

**Sortie** : une analyse dans la conversation. Pas de code. Un ADR seulement si l'utilisateur le demande (`/adr`).

## Étapes

1. **Cadrer le problème** avant toute solution.
   - Quel problème, pour qui, et pourquoi maintenant ? Quel est le coût de ne rien faire ?
   - Reformuler en une phrase et la faire valider si elle reste ambiguë (une question ciblée, pas un questionnaire).
2. **Séparer** :

   | Faits (preuve) | Contraintes (imposées) | Hypothèses (à vérifier) | Inconnues (bloquantes ?) |
   |---|---|---|---|

   Lire le code et la documentation pour établir les faits : `docs/architecture/` (vue d'ensemble, ADR, dette,
   attributs de qualité). Ne pas inventer de volume, de seuil ou de contrainte.
3. **Options** : de deux à quatre, réellement plausibles, dont « ne rien changer » quand c'est défendable.
4. **Comparer** selon les critères qui comptent ici (choisir, ne pas tout remplir par principe) :
   couplage et frontières, données et cohérence, transactions, disponibilité et résilience, sécurité, performance et
   capacité, exploitation, coût, compétences et taille d'équipe, réversibilité.
   Tableau option × critère, avec une phrase de justification par case importante.
5. **Compromis** : ce que chaque option sacrifie. Il n'y a pas d'option sans inconvénient.
6. **Recommandation conditionnelle** : « dans ce contexte, X, parce que… ; devient inadaptée si… ». Signaler le
   niveau de confiance et ce qui le ferait changer.
7. **Vérifiabilité** : fitness functions possibles (atomiques : une règle ; holistiques : une combinaison de
   propriétés) et conditions de réévaluation observables.
8. **Suites** : la décision mérite-t-elle un ADR (structurante, durable, coûteuse à inverser) ? Fait-elle apparaître
   une dette réelle (preuve) ou seulement un risque à investiguer ?

## Garde-fous

- Possibilité technique ≠ pertinence. La mode n'est pas un argument.
- Pas de vérité universelle : toute recommandation dit son contexte de validité.
- Ne pas présenter une hypothèse comme un fait, ni une recommandation comme une décision prise.
- Si l'utilisateur apprend (formation en cours, `docs/learning/PROGRESS.md`) : lui demander son raisonnement
  **avant** de donner le sien, puis le challenger.
- Signaler les limites : ce qui n'a pas été lu, mesuré ou vérifié.

## Format de sortie

```
## Problème
## Faits / contraintes / hypothèses / inconnues
## Options
## Comparaison
## Compromis
## Recommandation (contexte de validité, confiance)
## Vérification et réévaluation
## Suites proposées (ADR ? dette ? ticket ?)
```

## Démarrage

`$ARGUMENTS`
