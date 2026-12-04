# /ticket — Rédaction d'un ticket PronoApp (Vertical Slice · INVEST)

Crée un ticket `US-XXX` à partir d'une demande fonctionnelle. Produit une spec livrable end-to-end en respectant INVEST.

**Usage** : `/ticket <description>` ou `/ticket` (dialogue).

---

## Étape 1 — Numéro et contexte

1. Lire `docs/us/backlog.md` → dernier US + état du backlog.
2. Déterminer le prochain numéro (`ls docs/us/US-*.md | sort | tail -1`).
3. Si la demande est ambiguë (≤ 2 questions) : clarifier acteur, valeur métier, périmètre. Sinon continuer.

## Étape 2 — Analyse technique (lire le code)

Lire les fichiers pertinents pour cadrer le périmètre réel :
- Composants/screens touchés
- Endpoints API existants
- Modèle Prisma si persistance touchée
- Tickets déjà existants similaires ou dépendants

**Vertical slice** : le ticket doit couvrir toutes les couches nécessaires (data-service → API → mobile). Un ticket qui ne touche qu'une couche est acceptable uniquement si c'est intentionnel et explicitement borné.

## Étape 3 — Vérification INVEST

Évaluer chaque critère avant de rédiger :

| Critère | Question de contrôle |
|---|---|
| **I**ndependent | Les dépendances sont-elles toutes déclarées et terminées (✅) ? |
| **N**egotiable | Y a-t-il une alternative plus simple ? Si oui, la proposer. |
| **V**aluable | La valeur est-elle exprimable en "En tant que X, je veux Y afin de Z" ? |
| **E**stimable | Peut-on estimer en story points (1/2/3/5/8) avec les infos disponibles ? |
| **S**mall | Si > 5 pts → proposer un découpage avant de continuer. |
| **T**estable | Chaque CA est-il vérifiable sans ambiguïté (observable, binaire) ? |

Bloquer si **V** ou **T** ne peut pas être satisfait.

## Étape 4 — Maquette (si écran mobile touché)

Si le ticket crée ou modifie un écran :
→ **Invoquer `/mobile-ui-designer`** avec une description précise du screen.
→ Référencer le fichier généré dans le ticket (`**Maquette** : docs/v2/screens/<fichier>.html`).

Règle : pas de CA visuels sans maquette → le ticket serait non-Testable.

**Libellés** : chaque texte affiché par le ticket est fixé dans la section `## Libellés` (texte exact par état). Contrôles :
- Un même mot n'a qu'un seul sens sur un écran (ex. « joué » = match disputé **ou** prono posé, jamais les deux).
- Le libellé décrit l'état du point de vue utilisateur, sans contredire un autre élément visible (ex. « Non joué » sous « TERMINÉ »).

## Étape 5 — Rédaction du ticket

Créer `docs/us/US-XXX.md` :

```markdown
# US-XXX — [Titre]

**Priorité** : P1 | P2 | P3
**Module(s)** : `<chemins fichiers principaux>`
**Statut** : 📋 Backlog
**Dépend de** : US-YYY ✅ (ou —)
**Story points** : N
**Maquette** : docs/v2/screens/... *(si UI)*

> En tant que <rôle>, je veux <action> afin de <bénéfice>.

---

## Contexte

<Pourquoi maintenant ? Quel problème ou manque est adressé ?>

## Solution

<Approche retenue. Alternatives écartées si pertinent. Ne pas décrire l'implémentation détaillée — c'est le rôle de `/implement`.>

## Critères d'acceptation

- [ ] <CA observable, formulé en comportement, pas en code>
- [ ] ...

## Libellés *(si UI)*

| Écran / état | Texte affiché |
|---|---|
| <écran — état> | `<texte exact>` |

## Notes techniques *(si besoin)*

- <Contrainte ou risque non-évident>
```

## Étape 6 — Mise à jour backlog

Ajouter dans `docs/us/backlog.md` à la section `📋 Backlog` :
```
| US-XXX | [Titre] | P? | N pts | — |
```

---

## Règles

- **Pas de code** — la spec seulement. L'implémentation passe par `/implement`.
- **Pas de ticket sans valeur utilisateur** — un refactoring pur doit être rattaché à un CA observable.
- **Pas d'année hardcodée** — utiliser N, N-1, YYYY dans les exemples.
- **Si dépendance non ✅** → le signaler, proposer de reordonner le backlog.
- **Si > 5 pts** → proposer le découpage d'abord, ne pas rédiger un ticket trop large.
