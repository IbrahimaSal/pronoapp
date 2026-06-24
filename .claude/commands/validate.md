# /validate — Clôture d'un ticket PronoApp

Clôture le ticket courant, dresse le bilan, ouvre les tickets de suite.

**Usage** : `/validate US-042` ou `/validate` (ticket 🟡 En cours).

## Workflow

1. **Lire** `docs/us/backlog.md` + `docs/us/<TICKET>.md`. Identifier CA (cochés/non cochés), RETOUR-* associés, ticket suivant prioritaire.
2. **Bilan** affiché :
   ```
   ## Bilan US-XXX — [Titre]

   ### ✅ Traité
   - <CA et retours résolus>

   ### ⚠️ Points ouverts
   - <CA non cochés, retours deferred, limitations constatées>
   ```
3. **Marquer Terminé** dans `docs/us/<TICKET>.md` : statut `✅ Terminé`, CA cochés, déplacer dans `## ✅ Terminés` de `backlog.md`.
4. **Proposer** des tickets pour les points ouverts non triviaux (priorité suggérée). Ne pas créer automatiquement.
5. **Choix utilisateur** :
   ```
   A) Créer un ticket prioritaire pour <résumé point ouvert>
   B) Passer au prochain ticket : <numéro + titre>
   C) Autre
   ```
   - A → créer dans `backlog.md` (format `/chef-projet`), afficher numéro.
   - B → résumé du ticket suivant + dépendances. Ne pas démarrer — `/implement` est invoqué par l'utilisateur.
   - C → demande libre.

## Hors scope

Ne committe pas (utiliser `/commit`). Ne démarre pas le ticket suivant.
