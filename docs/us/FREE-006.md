# FREE-006 — Dépôt public présentable : README, captures, schéma d'architecture

**Priorité** : P1
**Module(s)** : `README.md`, `docs/`
**Statut** : 🔵 À faire
**Dépend de** : [FREE-002](./FREE-002.md), [FREE-004](./FREE-004.md)
**Story points** : 5
**Source** : plan d'action freelance (`dc/PLAN_ACTION_PROJETS.md`)

> En tant que lead technique qui évalue une candidature, je veux comprendre en trois minutes ce que fait le projet, comment il est construit et ce qui a été réellement livré, afin de décider si le profil mérite un entretien technique.

---

## Constat

`README.md` est encore le boilerplate généré par Nx : « Your new, shiny Nx workspace is almost ready »,
des liens vers la documentation Nx, un lien de connexion à Nx Cloud. En l'état, rendre le dépôt public
dessert la candidature : le premier écran donne l'impression d'un workspace vide.

Tout le matériau existe déjà dans `docs/` : specs fonctionnelles, specs techniques API, data-service,
mobile, rôles et administration, stratégie de test, 70 US et 21 fiches de bug. Il manque la vitrine.

## Plan du README

1. **Une phrase** : application mobile de pronostics sportifs entre amis, avec ligues privées, scores en direct et classements.
2. **Captures, immédiatement** : 4 écrans parmi dashboard, matchday de ligue, formulaire de pronostic, détail de match en direct, back-office d'administration.
3. **Lien d'installation Android** issu de [FREE-004](./FREE-004.md), et lien du Swagger en https issu de [FREE-003](./FREE-003.md).
4. **Schéma d'architecture** : les trois applications du monorepo (API métier, service de données, mobile), PostgreSQL, Redis, le flux temps réel. À produire en ASCII, dans l'esprit de celui de Trackshield.
5. **Stack**, une ligne par couche.
6. **Trois décisions d'ingénierie**, avec le pourquoi et l'alternative rejetée. Les plus parlantes :
   - le changement de fournisseur de données en cours de route, absorbé derrière une interface d'adapter et un registre, avec recentrage du périmètre sur le football ;
   - la machine à états explicite sur le cycle de vie d'un match, avec effets de bord par transition, plutôt que des mises à jour dispersées ;
   - le watermark persisté et la fenêtre incrémentale, pour tenir moins de 10 minutes de retard sur un résultat avec un quota d'API contraint.
7. **Lancer en local** : `docker compose`, les commandes du `Makefile`, les deux variantes locale et Docker.
8. **État réel** : périmètre V1 football, basket et tennis retirés lors du changement de fournisseur, ce qui reste hors périmètre.
9. **Chiffres vérifiables** : 81 routes, 33 écrans, 18 modèles de données, 224 cas de test dont des tests d'intégration sur base éphémère, 4 workflows de CI/CD, infrastructure Terraform.

## Actions

- [ ] Réécrire `README.md` selon le plan ci-dessus et archiver le contenu Nx utile dans `docs/` si besoin
- [ ] Produire 4 captures d'écran avec un jeu de données propre (pseudos et ligues présentables)
- [ ] Dessiner le schéma d'architecture
- [ ] Ajouter une licence (MIT) — `package.json` déclare déjà `"license": "MIT"` sans fichier correspondant
- [ ] Vérifier qu'aucune capture ne montre de données personnelles réelles
- [ ] Basculer le dépôt en public, après [FREE-002](./FREE-002.md) uniquement

## Critères d'acceptation

- [ ] Une capture apparaît dans les 30 premières lignes du README
- [ ] Plus aucune mention du boilerplate Nx
- [ ] Les commandes de lancement local ont été rejouées depuis un clone neuf
- [ ] Le fichier LICENSE existe
- [ ] Le dépôt est public et l'historique ne contient plus de `.env`
