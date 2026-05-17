# /validate — Clôture d'un ticket PronoApp

Clôture le ticket courant, documente les retours traités et les points ouverts, puis guide vers la prochaine action.

**Usage** : `/validate US-042` ou `/validate BUG-007`

---

## Workflow

### 1. Lire le backlog
Lis `docs/backlog.md` intégralement. Identifie :
- Le ticket `$ARGUMENTS` (ou le premier `🟡 En cours` si aucun argument)
- Ses critères d'acceptation (cochés / non cochés)
- Tous les RETOUR-XXX-Y associés à ce ticket dans le fichier
- Le ticket suivant dans l'ordre de priorité (premier `🔵 À faire`)

### 2. Bilan des retours

Constitue deux listes :

**Retours traités** : critères d'acceptation cochés + RETOUR marqués ✅ ou corrigés dans la session courante.

**Points ouverts** : critères non cochés + RETOUR non résolus ou marqués "deferred" + limitations connues constatées pendant l'implémentation.

Affiche ce bilan à l'utilisateur sous cette forme :

```
## Bilan US-XXX — [Titre]

### ✅ Traité
- [liste des CA et retours résolus]

### ⚠️ Points ouverts
- [liste des CA non cochés, retours deferred, limitations]
```

### 3. Marquer le ticket Terminé dans le backlog

Dans `docs/backlog.md` :
1. Statut → `✅ Terminé`
2. Cocher tous les CA résolus : `- [x] ...`
3. Déplacer le ticket en section `## ✅ Terminés` (créer la section si absente, en bas du fichier)

### 4. Créer les tickets pour les points ouverts

Pour chaque point ouvert non trivial : proposer un ticket BUG ou US en précisant la priorité suggérée. Ne pas créer automatiquement — afficher la proposition et attendre la décision de l'utilisateur à l'étape 5.

### 5. Poser les deux questions

```
Que faire ensuite ?

A) Créer un ticket prioritaire pour [résumé du point ouvert le plus impactant]
B) Passer au prochain ticket : [numéro et titre du ticket suivant dans le backlog]
C) Autre (précise)
```

Attendre la réponse de l'utilisateur :
- **A** → créer le ticket dans `docs/backlog.md` (format standard chef-projet), l'ajouter en P1/P2 selon l'impact, puis afficher le numéro créé.
- **B** → afficher un résumé du prochain ticket et ses dépendances. Ne pas démarrer l'implémentation — l'utilisateur doit invoquer `/implement` explicitement.
- **C** → traiter la demande libre.

---

## Ce que ce skill ne fait pas

- Il ne committe pas — utiliser `/commit` avant ou après.
- Il ne démarre pas l'implémentation du ticket suivant — c'est `/implement` qui est invoqué par l'utilisateur.
