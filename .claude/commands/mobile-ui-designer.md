---
name: mobile-ui-designer
description: Generate premium-quality mobile app screen mockups on demand from a simple prompt. Use this skill whenever the user asks to create, design, or generate a mobile screen, app UI, mockup, interface, or any mobile component — even if they just say "make me a login screen" or "show me what X would look like on mobile". This skill encodes production-grade UX/UI best practices for dark-mode mobile apps and outputs polished HTML mockups that look like real app screens. Always use this skill before writing any mobile UI code.
---

# Mobile UI Designer — PronoApp

Generate premium mobile app screen mockups from a prompt. Output is always a **self-contained HTML file** saved in `docs/v2/screens/` following the PronoApp design system.

---

## PronoApp Context

- **App** : application de pronostics sportifs (football ⚽, basketball 🏀, tennis 🎾)
- **Output dir** : `docs/v2/screens/<screen-name>.html`
- **Existing screens** (ne pas régénérer sans demande explicite) :
  - `screens-1-auth-home.html` — Auth, Home
  - `screens-2-ligues-matchs.html` — Ligues, Matchday, CompetitionDetail, EventDetail, Live Timeline
  - `screens-3-pronos-scoring.html` — Formulaires prono (football/basket/tennis), MyPredictions, Scoring Breakdown
  - `screens-4-progression.html` — Progression utilisateur
  - `screens-5-admin.html` — Admin
  - `screens-pronos-rapide.html` — Quick prediction (bottom sheet)
  - `screens-pronos-approfondi.html` — Deep prediction par sport + états
  - `screens-matchdetail-live.html` — MatchDetail LIVE (3 sports)
  - `screens-matchdetail-fini.html` — MatchDetail FINISHED (vainqueur, circonstances, compos terrain, stats basket)
  - `screens-mes-pronos.html` — Mes Pronostics + Scoring Breakdown
  - `screens-progression.html` — UserStats, Badges, Gamification
  - `screens-notifications.html` — Centre notifs + préférences
  - `screens-competition.html` — CompetitionDetail
  - `screens-admin-scoring.html` — AdminScoring + AdminLeagueRules

**Nav bar standard PronoApp** (inclure dans tout fichier screens-*) :
```html
<div class="nav-bar">
  <strong style="color:var(--cyan);margin-right:6px">PronoApp Screens</strong>
  <a href="screens-1-auth-home.html">① Auth</a>
  <a href="screens-2-ligues-matchs.html">② Ligues</a>
  <a href="screens-3-pronos-scoring.html">③ Pronos</a>
  <a href="screens-pronos-rapide.html">⚡ Rapide</a>
  <a href="screens-pronos-approfondi.html">🎯 Approfondi</a>
  <a href="screens-matchdetail-live.html">🔴 Live</a>
  <a href="screens-matchdetail-fini.html">✅ Fini</a>
  <a href="screens-mes-pronos.html">📋 Mes Pronos</a>
  <a href="screens-progression.html">🏅 Progression</a>
  <a href="screens-notifications.html">🔔 Notifs</a>
  <a href="screens-competition.html">🏆 Compét</a>
  <a href="screens-admin-scoring.html">⚙️ Admin</a>
</div>
```
Marquer le fichier courant avec la classe `active`.

---

## Output Format

Toujours produire un **fichier HTML autonome** avec :
- Fond page sombre (`#080c12`)
- Un ou plusieurs phone frames (375px, `border-radius: 26px`) côte à côte
- Chaque phone : notch pill, status bar (9:41 / 5G), body scrollable, bottom nav optionnelle
- Label en dessous de chaque phone (nom de l'écran)
- Responsive : repasse en colonne unique sur petits viewports
- Nav bar PronoApp en haut

---

## Design Tokens — STRICTS

Toujours utiliser ces tokens exactement. Ne jamais inventer de valeurs arbitraires.

### Couleurs
```css
:root {
  --bg:    #080c12;
  --s1:    #0f1520;
  --s2:    #161e2e;
  --s3:    #1e293b;
  --b:     #1e293b;
  --bl:    #2d3f57;

  --t:     #f1f5f9;
  --t2:    #94a3b8;
  --t3:    #4b5e78;

  --cyan:  #00e5ff;   --cd: rgba(0,229,255,.12);
  --blue:  #3b82f6;   --bd: rgba(59,130,246,.12);
  --green: #22c55e;   --gd: rgba(34,197,94,.12);
  --orange:#f59e0b;   --od: rgba(245,158,11,.12);
  --red:   #ef4444;   --rd: rgba(239,68,68,.12);
  --purple:#a78bfa;   --pd: rgba(167,139,250,.12);
  --gold:  #fbbf24;

  --fu: 'Outfit', sans-serif;
  --fc: 'DM Mono', monospace;
}
```

### Système de spacing — STRICT
Uniquement ces valeurs : `4px  8px  12px  16px  20px  24px  32px  48px`
Jamais de valeurs hors système (7px, 11px, 13px, 19px…).

### Échelle typographique
```
32px / 800  → hero number, score
24px / 800  → titre écran
18px / 700  → titre section
15px / 600  → titre card
14px / 400  → body
12px / 400  → label secondaire
10px / 700  → micro label, tag uppercase
8px  / 600  → status bar uniquement
```
Minimum absolu : 8px. Body text minimum : 14px (12px toléré en contexte dense).

### Border Radius
```
4px   → tags, badges
8px   → inputs, small chips
12px  → buttons
16px  → cards
24px  → large cards, modals
26px  → phone frame
9999px → pills, avatars
```

---

## Règles UX — Appliquer toujours

### Hiérarchie
- Une seule action primaire par écran
- Ordre de poids visuel : titre → donnée principale → action → info secondaire
- Créer la hiérarchie par taille + contraste + poids — pas seulement par couleur

### Espacement & Respiration
- Padding interne card : minimum 16px
- Espace entre sections : minimum 20px
- Jamais de blocs empilés sans respiration
- Zone de repos entre header et contenu : 16–24px

### Usage des couleurs
- Cyan = action primaire / état actif
- Green = succès / correct
- Red = danger / live / erreur
- Orange = urgent / warning
- Gris = secondaire, désactivé
- Jamais de couleur accent à titre décoratif — elles doivent porter du sens

### Cards
- Une information centrale par card
- Padding ≥ 16px sur tous les côtés
- `border: 1px solid var(--bl)` pour la définition en dark mode
- Maximum 4 points de donnée par card

### Boutons
- CTA principal : pleine largeur, haut contraste (`background: var(--cyan); color: var(--bg)`)
- Secondaire : outlined (`border: 1px solid var(--bl); color: var(--t)`)
- Danger : (`background: var(--rd); color: var(--red)`)
- Hauteur minimale : 48px (touch target)
- Toujours icône + label sur les actions primaires

### Bottom Navigation
- Maximum 5 items
- Actif : `var(--cyan)` ; Inactif : `var(--t3)`
- Zone de tap : minimum 48px
- Police labels : 8px, centrée sous l'icône

### Typographie
- `var(--fc)` (DM Mono) pour les chiffres, scores, codes, timestamps
- `var(--fu)` (Outfit) pour tout le reste
- Labels uppercase : `font-size: 10px; letter-spacing: 1.5px; font-weight: 700`

### États
- Live/actif : point rouge avec glow `box-shadow: 0 0 10px rgba(239,68,68,.6)`
- Tab sélectionné : cyan
- Désactivé : `color: var(--t3); opacity: 0.5`
- Urgent : badge orange
- Succès : fond vert teinté `var(--gd)`

---

## Placement & Zones Pouce — Fitts' Law appliqué au mobile

La loi de Fitts dit : le temps pour atteindre une cible dépend de sa taille ET de sa distance. Sur mobile, la distance se traduit par la position sur l'écran par rapport à la zone naturelle du pouce.

### Zones d'accessibilité (téléphone tenu à une main)
```
┌─────────────────┐
│  ⚠️  ZONE MORTE  │  ← haut de l'écran — pouce ne l'atteint pas facilement
│   (éviter CTAs) │
├─────────────────┤
│                 │
│  ✅  ZONE OK    │  ← milieu — accessible mais pas idéal
│                 │
├─────────────────┤
│  🎯 ZONE POUCE  │  ← bas de l'écran — zone naturelle, effort minimal
│  (CTAs ici)     │
└─────────────────┘
```

### Règles de placement

**Actions primaires en bas**
- Le CTA principal (`✓ SOUMETTRE`, `🎯 PRONOSTIQUER`) doit toujours être dans la moitié basse de l'écran
- Si le contenu scrolle, le CTA reste fixé en bas (`position: sticky; bottom: 0`)
- Ne jamais placer le bouton principal en haut de l'écran même s'il est visuellement logique

**Actions dangereuses isolées**
- `Supprimer`, `Quitter la ligue`, `Annuler le prono` → jamais adjacent au CTA principal
- Séparation minimale : 24px entre une action dangereuse et une action primaire
- Préférer les mettre après un scroll ou dans un menu secondaire

**Espacement entre cibles adjacentes**
- Deux éléments tappables côte à côte : gap minimum **8px**, idéalement **12px**
- Deux boutons dans une même rangée (ex: "Rapide / Approfondi") : padding interne ≥ 16px chacun
- Liste d'items tappables (matchs, pronos) : hauteur minimum **56px** par ligne

**Hiérarchie de taille**
- CTA principal : hauteur **48px** minimum — souvent 56px
- Action secondaire : hauteur **44px**
- Action tertiaire / lien texte : hauteur **40px** (acceptable car peu critique)
- Jamais deux actions de même importance avec la même taille — la taille communique la priorité

### Checklist Fitts (ajouter à la vérification)
- [ ] CTA principal dans la moitié basse ou sticky en bas ?
- [ ] Actions dangereuses séparées de ≥ 24px du CTA ?
- [ ] Gap ≥ 8px entre toutes les cibles adjacentes ?
- [ ] Bouton principal plus grand que le bouton secondaire ?
- [ ] Aucun élément interactif critique dans le quart supérieur de l'écran ?

---

## Phone Frame Template

```html
<div class="phone">
  <div style="height:6px;background:var(--bg);display:flex;justify-content:center;align-items:center;padding-top:1px">
    <div style="width:40px;height:3px;border-radius:2px;background:var(--bl)"></div>
  </div>
  <div style="display:flex;justify-content:space-between;padding:4px 12px 0;font-size:8px;color:var(--t3);font-family:var(--fc)">
    <span>9:41</span><span>5G ▌▌▌</span>
  </div>
  <div style="padding:12px 16px 0">
    <!-- CONTENU ICI -->
  </div>
  <!-- Bottom nav optionnelle -->
  <div style="display:flex;border-top:1px solid var(--bl);padding:8px 0 4px;margin-top:auto">
    <!-- items nav -->
  </div>
</div>
```

CSS page wrapper :
```css
body { background:var(--bg);color:var(--t);font-family:var(--fu);margin:0;padding:32px; }
.screens { display:flex;flex-wrap:wrap;gap:32px;justify-content:center; }
.phone { background:var(--s1);border-radius:26px;border:2px solid var(--bl);width:375px;min-height:720px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 64px rgba(0,0,0,.6); }
.label { text-align:center;font-size:10px;color:var(--t3);margin-top:12px;font-weight:600;text-transform:uppercase;letter-spacing:.8px; }
.nav-bar { background:var(--s1);border-bottom:1px solid var(--b);padding:14px 24px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;position:sticky;top:0;z-index:50; }
.nav-bar a { font-size:11px;color:var(--t2);text-decoration:none;padding:4px 10px;border-radius:6px;border:1px solid var(--b); }
.nav-bar a:hover { background:var(--s2);color:var(--t); }
.nav-bar .active { background:var(--cd);color:var(--cyan);border-color:rgba(0,229,255,.25); }
```

---

## Composants PronoApp

### Carte match
```html
<div style="background:var(--s2);border-radius:16px;padding:12px 16px;margin-bottom:8px;border:1px solid var(--b)">
  <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
    <div style="flex:1;font-size:15px;font-weight:700">PSG</div>
    <div style="background:var(--s3);border-radius:8px;padding:4px 12px;font-family:var(--fc);font-weight:800;font-size:18px;color:var(--cyan);border:1px solid var(--bl)">2 – 1</div>
    <div style="flex:1;font-size:15px;font-weight:700;text-align:right">Bayern</div>
  </div>
  <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:var(--t2)">
    <span>⚽ Champions League</span>
    <span style="background:var(--rd);color:var(--red);border:1px solid rgba(239,68,68,.3);padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700">● LIVE 67'</span>
  </div>
</div>
```

### Widget "Mon Prono"
```html
<div style="background:var(--gd);border:1px solid rgba(34,197,94,.2);border-radius:16px;padding:16px;margin-bottom:12px">
  <div style="font-size:10px;font-weight:700;color:var(--green);letter-spacing:1px;margin-bottom:8px">MON PRONO</div>
  <div style="display:flex;justify-content:space-between;align-items:center">
    <div>
      <div style="font-size:15px;font-weight:700;font-family:var(--fc)">PSG 2–1</div>
      <div style="font-size:12px;color:var(--t2);margin-top:4px">✓ Vainqueur · 1er buteur: Mbappé</div>
    </div>
    <div style="text-align:right">
      <div style="font-size:24px;font-weight:800;color:var(--cyan);font-family:var(--fc)">~195</div>
      <div style="font-size:10px;color:var(--t3)">pts potentiels</div>
    </div>
  </div>
</div>
```

### Score hero (match terminé)
```html
<div style="background:var(--s2);border-radius:16px;padding:20px;text-align:center;margin-bottom:12px;border:1px solid var(--b)">
  <div style="display:flex;align-items:center;justify-content:space-around;margin-bottom:12px">
    <div style="text-align:center">
      <div style="font-size:28px;margin-bottom:4px">🤍</div>
      <div style="font-size:15px;font-weight:800;color:var(--t)">Real Madrid</div>  <!-- gagnant = blanc -->
    </div>
    <div style="font-family:var(--fc);font-size:32px;font-weight:800;color:var(--cyan)">3 – 1</div>
    <div style="text-align:center">
      <div style="font-size:28px;margin-bottom:4px;opacity:.4">🔵</div>
      <div style="font-size:15px;font-weight:700;color:var(--t3)">PSG</div>  <!-- perdant = dim -->
    </div>
  </div>
  <span style="background:var(--s3);color:var(--t2);border:1px solid var(--bl);padding:4px 12px;border-radius:4px;font-size:10px;font-weight:700">TERMINÉ</span>
</div>
```

### Champ de score (prono)
```html
<div style="width:56px;height:56px;background:var(--s3);border:2px solid var(--cyan);border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800;color:var(--cyan);font-family:var(--fc)">2</div>
```

### Potentiel de points
```html
<div style="background:linear-gradient(90deg,rgba(0,229,255,.07),rgba(59,130,246,.07));border:1px solid rgba(0,229,255,.14);border-radius:16px;padding:12px 16px;margin-bottom:12px">
  <div style="font-size:12px;color:var(--t2);margin-bottom:4px">MAX POTENTIEL · ×2.0 (cote outsider)</div>
  <div style="font-size:24px;font-weight:800;color:var(--cyan);font-family:var(--fc)">~310 pts</div>
  <div style="font-size:12px;color:var(--t3);margin-top:4px">+20 Early Bird si soumis maintenant · 🔥 Série ×7</div>
</div>
```

---

## Processus de génération

Quand une demande de screen arrive :

1. **Identifier** le type d'écran et l'action clé de l'utilisateur
2. **Définir** la hiérarchie de contenu (qu'est-ce qui est le plus important ?)
3. **Choisir** les composants nécessaires
4. **Appliquer** le système de spacing — jamais à l'œil
5. **Assigner** les couleurs sémantiquement
6. **Vérifier** avant d'écrire :
   - [ ] Une action primaire ?
   - [ ] Hiérarchie évidente en 1 seconde ?
   - [ ] Spacing system respecté ?
   - [ ] Touch targets ≥ 48px ?
   - [ ] Aucune couleur décorative ?
   - [ ] Texte ≥ 8px partout ?
   - [ ] Cards respirent (padding ≥ 16px) ?
7. **Écrire** le fichier HTML complet dans `docs/v2/screens/`

---

## Anti-Patterns — Jamais

- ❌ `padding: 7px` ou toute valeur hors système
- ❌ `font-size: 6px` ou en dessous de 8px
- ❌ `#000000` ou `#ffffff` comme fond/texte
- ❌ `border: 1px solid #333` — utiliser `var(--bl)`
- ❌ Cyan sur tous les éléments
- ❌ Plus de 5 points de donnée dans une card
- ❌ Gradient sur chaque card
- ❌ Touch target < 48px sur les éléments interactifs
- ❌ Texte en majuscules sur le body (uniquement micro labels)
- ❌ Couleurs hex hardcodées hors de la palette tokens
- ❌ Écrire du code mobile React Native sans avoir d'abord designé le screen avec ce skill
