# /tests-acceptation — Tests d'acceptation indépendants de l'implémentation

Transforme les critères d'acceptation d'un ticket en scénarios observables, **avant** le code et sans le lire, puis
les fait valider par l'utilisateur. Les scénarios approuvés deviennent la référence d'acceptation : le code s'y
conforme, jamais l'inverse.

Complète `/test-strategy` : `/tests-acceptation` dit **quoi** prouver (comportements, depuis la spec) ;
`/test-strategy` dit **comment** au niveau technique (unitaire, intégration, E2E, fichiers de spec).

**Usage** : `/tests-acceptation <TICKET>`. Appelé par `/implement` en phase 1.

## Workflow

1. **Déléguer la conception** au subagent `test-designer` avec le numéro du ticket. Il lit la spécification, pas le
   code. Pour un ticket de 1 ou 2 points sans règle métier, l'orchestrateur peut le faire lui-même, en respectant les
   mêmes interdits.
2. **Relire le rapport** : chaque CA couvert ? niveau le plus bas qui prouve ? résultat observable et exact ?
3. **Poser les ambiguïtés** à l'utilisateur (questions fermées). Ne pas trancher une règle métier à sa place.
4. **Écrire** la section `## Tests d'acceptation` du ticket :

   ```markdown
   ## Tests d'acceptation

   **Statut** : proposés | approuvés le AAAA-MM-JJ

   | ID | CA | Scénario | Niveau | Résultat observable attendu | Test |
   |---|---|---|---|---|---|
   | TA-1 | CA 1 | Joueur connecté, match à venir confirmé à moins de 24 h | Playwright web | Carte : `18:00 · dans 22h 20min` | `web/e2e/…spec.ts` |
   ```

   La colonne `Test` se remplit à l'implémentation (chemin du test qui prouve le scénario).
5. **Faire approuver** : statut `approuvés` seulement sur accord explicite.

## Règles absolues

- Le résultat attendu vient de la spécification et des `## Libellés`, jamais du code existant.
- Un scénario approuvé ne se modifie, ne s'affaiblit ni ne se supprime sans accord de l'utilisateur, écrit dans le
  ticket (date et raison). Cela vaut aussi pour son test.
- Pas de délai fixe dans un test E2E : attendre un état observable.
- Un scénario impossible à automatiser (ex. rendu sur appareil Android) reste dans la matrice avec le niveau
  `appareil` et une vérification manuelle décrite.

## Niveaux disponibles

| Niveau | Outil | Quand |
|---|---|---|
| Unitaire | Jest (api, data-service, libs) / Vitest (web) | Règle pure : calcul de points, formats, état d'une carte |
| Intégration | TestContainers PostgreSQL | Repository, synchronisation, idempotence |
| E2E API | Supertest | Contrat HTTP, rôles, codes d'erreur |
| E2E web | Playwright (suite rejouable : US-114) | Parcours visibles dans le navigateur |
| E2E mobile | Maestro sur émulateur Android (US-115), simulateur iOS (US-116) | Parcours critiques de l'app : peu de scénarios, la logique partagée reste en unitaire |
| Appareil | Vérification manuelle (`/mobile-impl`) | Rendu visuel (troncatures, emojis), tant qu'aucune suite ne le couvre |

## Démarrage

`$ARGUMENTS`
