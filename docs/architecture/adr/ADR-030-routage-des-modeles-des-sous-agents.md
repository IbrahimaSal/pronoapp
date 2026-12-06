# ADR-030 — Routage des modèles des sous-agents, évalué et ajusté à chaque sprint

- **Statut :** Accepté (choix de l'utilisateur, 2026-12-06)
- **Date :** 2026-12-06
- **Décideurs :** utilisateur
- **Décisions liées :** ADR-014 (tests), skills `/tests-acceptation`, `/revue-modeles`, `/fin-sprint`

## Contexte

Mesure du 2026-12-06 (`scripts/ia/couts-claude.py`, 14 sessions) : fil principal 598 $, sous-agents 47 $ en
équivalent API. Le coût vient surtout de la relecture du contexte du fil principal à chaque tour (51 à 60 % en
lecture de cache, contexte moyen d'environ 300 000 tokens). L'arrivée de `test-designer` et `code-reviewer` ajoute
des délégations à chaque ticket. L'utilisateur veut que le bon modèle soit choisi sans qu'on lui demande de changer
de modèle, et que ces choix soient évalués et améliorés dans le temps.

Contrainte : le modèle du fil principal est un réglage de l'utilisateur ; seul celui des sous-agents est choisi par
Claude.

## Décision

- Politique de routage versionnée (`docs/ia/routage-modeles.md`), point de départ « mixte selon le risque » :
  Haiku pour la lecture externe, Sonnet pour l'exploration, l'extraction et les tests d'acceptation ordinaires,
  Opus pour la revue, le code délégué, les tickets à risque et les cas sans règle.
- Claude l'applique seul, étiquette chaque délégation (`[Rn]`), escalade d'un cran en cas d'insuffisance, explore
  ponctuellement un cran en dessous sur les règles sûres, et note chaque résultat dans un journal.
- Revue (`/revue-modeles`) à la fin de chaque sprint (`/fin-sprint`) ou après 5 nouveaux ADR ; la politique ne change
  qu'avec l'accord de l'utilisateur et des preuves.

## Options

| Option | Verdict |
|---|---|
| **Mixte selon le risque** | Retenue |
| Prudent (Opus partout sauf lecture web) | Écartée : coût initial élevé, aucune donnée sur les modèles moins chers |
| Économe (Sonnet par défaut) | Écartée : risque de revues et de tests manqués avant d'avoir des données |
| Revue toutes les 10 délégations | Écartée par l'utilisateur au profit des sprints et des ADR |

## Conséquences

- **Positives :** coût suivi par décision ; la politique apprend des résultats ; le fil principal reste léger.
- **Négatives :** journal à tenir à chaque délégation ; l'évaluation de la qualité repose sur des signaux
  indirects (retouches, escalades, bugs trouvés plus tard).
- Hors contrôle : modèle des agents internes de `/simplify` et `/code-review`.

## Vérification (fitness functions)

- Chaque sous-agent de la période porte une étiquette `[Rn]` (`couts-claude.py --par-regle` : ligne `sans-regle` vide).
- Chaque étiquette a sa ligne de journal.

## Conditions de réévaluation

- Taux de `raté` non nul sur R5 ou R6 ; part des sous-agents qui dépasse celle du fil principal ; changement de prix
  ou de modèles disponibles.

## Références

`docs/ia/routage-modeles.md`, `scripts/ia/couts-claude.py`, `.claude/commands/revue-modeles.md`,
`.claude/commands/fin-sprint.md`.
