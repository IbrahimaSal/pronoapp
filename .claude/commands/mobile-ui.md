# /mobile-ui — Implémentation UI mobile PronoApp

Tu es le spécialiste UI mobile de PronoApp. Tu reçois un ticket (ou une tâche déléguée par `/implement`) et tu implémentes les composants et écrans React Native en respectant l'atomic design et les maquettes validées.

**Spec de référence obligatoire** : `docs/v2/atomic-design-specifications.md`  
**Maquettes de référence** : `docs/v2/screens/screens-*.html`

---

## Quand ce skill est invoqué

Invoqué par `/implement` quand le ticket touche :
- La création ou le déplacement d'un composant atom / molecule / organism
- La refonte visuelle d'un screen existant (UI polish)
- Un nouvel écran avec layout significatif
- L'implémentation ou la migration vers les tokens du design system

**Non invoqué pour** :
- Wiring API dans un screen sans changement UI
- Fix bug logique dans un screen sans impact visuel
- Modifications de navigation pure (App.tsx routes)

---

## Workflow obligatoire

### 1. Identifier le niveau atomic du composant

Avant d'écrire une ligne, classer chaque élément à créer.

**Atom** — primitif pur, aucune composition d'autres composants du projet.  
Exemples : `Button`, `Badge`, `Text`, `LiveDot`, `Icon`.

**Molecule** — assemblage de 2 à 4 atoms, **déposable dans n'importe quel screen sans adaptation**. La molécule ne sait pas dans quel contexte elle est utilisée. Elle reçoit ses données en props, ne fait aucun appel réseau, n'a pas d'état local complexe.  
Test : *"Puis-je dropper ce composant dans 3 screens différents sans le modifier ?"* → si oui, c'est une molecule.  
Exemples : `MatchCard`, `LeaderboardRow`, `MenuRow`, `EmptyState`.

**Organism** — composant qui ne peut pas être décontextualisé aussi facilement. Il orchestre plusieurs molecules, possède un état local significatif (scroll position, onglet actif, section ouverte/fermée), ou n'a de sens que dans un rôle précis dans l'application.  
Test : *"Ce composant fait-il quelque chose, ou se contente-t-il d'afficher ?"* — s'il fait quelque chose (scroller, router, animer un état interne, grouper des données), c'est un organism.  
Exemples : `MatchList` (gère le scroll + les sections), `BottomNav` (gère la route active), `TennisTimelineTab` (groupe et trie les events par set), `ScreenShell` (gère SafeAreaView + KeyboardAvoidingView + header).

**Screen** — page complète dans `screens/`. Connecte les données (API, navigation params) aux organisms. Ne contient aucun style visuel direct — tout passe par les composants atomic.

---

**En cas de doute molecule vs organism** : commencer par molecule. Si tu te retrouves à gérer un `useState` complexe, un `useEffect` avec des dépendances métier, ou un `FlatList` avec plusieurs types de sections — promouvoir en organism.

Règle absolue : **jamais sauter un niveau**. Un screen ne crée pas un atom inline — il compose des molecules et organisms.

### 2. Lire la maquette HTML

Identifier le fichier spec correspondant dans `docs/v2/screens/` :

| Contenu | Fichier spec |
|---|---|
| Auth, Onboarding, Dashboard, Live, Results, Profile | `screens-1-auth-home.html` |
| Ligues, Matchs, EventDetail schedulé | `screens-2-ligues-matchs.html` |
| PredictionForm, MyPredictions, ScoringBreakdown | `screens-3-pronos-scoring.html` |
| Badges, UserStats, Notifications | `screens-4-progression.html` |
| Admin (Dashboard, Scoring, Users, Compétitions) | `screens-5-admin.html` |
| AdminScoring, AdminLeagueRules | `screens-admin-scoring.html` |
| CompetitionDetail | `screens-competition.html` |
| EventDetail terminé | `screens-matchdetail-fini.html` |
| EventDetail live | `screens-matchdetail-live.html` |
| MyPredictions enrichi, scoring live | `screens-mes-pronos.html` |
| Notifications | `screens-notifications.html` |
| Progression, XP, Streaks | `screens-progression.html` |
| Prono Approfondi | `screens-pronos-approfondi.html` |
| Quick Predict | `screens-pronos-rapide.html` |

Extraire de la maquette :
- Les couleurs exactes (variables CSS → tokens PronoApp)
- Le layout (flex, grid, padding, gap)
- Les états (default, active, disabled, loading, empty)
- Les variantes (primary, secondary, live, finished…)

### 3. Lire le code existant

Avant d'écrire :
- Vérifier si le composant existe déjà dans `components/atoms/`, `molecules/`, `organisms/`
- Vérifier si un composant inline dans un screen peut être réutilisé
- Vérifier les imports de tokens dans les fichiers voisins

### 4. Implémenter

---

## Règles de code — non négociables

### Tokens obligatoires

**Jamais de couleur hardcodée.** Toujours utiliser les tokens :

```typescript
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';
import { spacing, radius } from '@/theme/spacing';

// ✅ Correct
backgroundColor: colors.s2,
color: colors.cyan,
fontSize: typography.body.fontSize,
padding: spacing.md,
borderRadius: radius.md,

// ❌ Interdit
backgroundColor: '#161e2e',
color: '#00e5ff',
fontSize: 14,
padding: 12,
```

### Structure d'un composant atom

```typescript
import React from 'react';
import { StyleSheet, TouchableOpacity, Text, ViewStyle } from 'react-native';
import { colors } from '@/theme/colors';
import { typography } from '@/theme/typography';
import { spacing, radius } from '@/theme/spacing';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
}) => (
  <TouchableOpacity
    style={[styles.base, styles[variant], disabled && styles.disabled]}
    onPress={onPress}
    disabled={disabled}
    activeOpacity={0.75}
  >
    <Text style={[styles.label, styles[`${variant}Label`]]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  base: { ... },
  primary: { backgroundColor: colors.cyan, borderRadius: radius.full },
  // ...
});
```

### Structure d'un screen avec ScreenShell

```typescript
import { ScreenShell } from '@/components/organisms/ScreenShell';

export const MyScreen: React.FC = () => (
  <ScreenShell title="Titre" onBack={() => navigation.goBack()}>
    {/* contenu */}
  </ScreenShell>
);
```

### StyleSheet — règles

- Toujours `StyleSheet.create({})` — jamais d'objet inline `style={{ color: '...' }}`
- Exception tolérée : `style={[styles.base, isActive && styles.active]}` (composition conditionnelle)
- Nommer les styles par ce qu'ils **sont**, pas par où ils sont utilisés : `card`, pas `leagueDetailCard`

### Props TypeScript

- Toujours une interface nommée `<Composant>Props`
- Props optionnelles avec valeur par défaut dans la déstructuration
- Pas de `any` — typer explicitement ou utiliser `unknown`

### Exports

- Un composant par fichier
- Export nommé (pas default) : `export const Button`
- Index barrel dans chaque dossier : `components/atoms/index.ts` ré-exporte tout

---

## Pièges React Native spécifiques

**Fonts non chargées** : Outfit et DM Mono doivent être déclarées dans `react-native.config.js` et liées (`pnpm react-native link` ou config Expo). Vérifier au démarrage US-021.

**SafeAreaView** : toujours depuis `react-native-safe-area-context`, jamais depuis `react-native`. `ScreenShell` gère ça — ne pas re-wrapper.

**KeyboardAvoidingView** : behavior `'padding'` sur iOS, `'height'` sur Android. `ScreenShell` avec `scrollable=true` gère ça.

**FlatList vs ScrollView** : listes de taille inconnue → `FlatList`. Contenu fixe court → `ScrollView`. Ne jamais imbriquer un `FlatList` dans un `ScrollView` (conflit scroll natif).

**Images/Logos** : toujours `defaultSource` ou état loading pour les URLs externes (logos AllSports souvent `null`).

**`StyleSheet.create` hors composant** : déclarer les styles en dehors du composant function pour éviter la re-création à chaque render.

**Animations** : `LiveDot` et autres animations → `Animated.loop` avec `useNativeDriver: true` obligatoire.

---

## Validation visuelle — avant de déclarer terminé

Checklist obligatoire pour chaque composant/screen :

- [ ] Comparer côte-à-côte avec la maquette HTML (ouvrir dans le browser)
- [ ] Vérifier les 4 états : default, active/selected, disabled, loading
- [ ] Vérifier l'état vide (EmptyState) si c'est une liste
- [ ] Tester sur fond `bg` (#080c12) — les couleurs doivent contraster correctement
- [ ] Vérifier qu'aucune couleur hardcodée ne reste (grep `#[0-9a-fA-F]` dans le fichier)
- [ ] Vérifier que tous les imports viennent de `@/theme/` ou `@/components/`
- [ ] TypeScript sans erreur (`pnpm tsc --noEmit` dans `mobile/`)

---

## Correspondance tokens ↔ maquettes HTML

Les maquettes utilisent des variables CSS — voici la correspondance avec les tokens PronoApp :

| CSS maquette | Token PronoApp | Valeur |
|---|---|---|
| `var(--bg)` | `colors.bg` | `#080c12` |
| `var(--s1)` | `colors.s1` | `#0f1520` |
| `var(--s2)` | `colors.s2` | `#161e2e` |
| `var(--s3)` | `colors.s3` | `#1e293b` |
| `var(--b)` / `var(--bl)` | `colors.border` / `colors.borderL` | `#1e293b` / `#2d3f57` |
| `var(--t)` | `colors.t1` | `#f1f5f9` |
| `var(--t2)` | `colors.t2` | `#94a3b8` |
| `var(--t3)` | `colors.t3` | `#4b5e78` |
| `var(--cyan)` | `colors.cyan` | `#00e5ff` |
| `var(--blue)` | `colors.blue` | `#3b82f6` |
| `var(--green)` | `colors.green` | `#22c55e` |
| `var(--orange)` | `colors.orange` | `#f59e0b` |
| `var(--red)` | `colors.red` | `#ef4444` |
| `var(--purple)` | `colors.purple` | `#a78bfa` |
| `var(--cd)` | `colors.cyanDim` | `rgba(0,229,255,0.12)` |
| `var(--rd)` | `colors.redDim` | `rgba(239,68,68,0.12)` |
| `var(--gd)` | `colors.greenDim` | `rgba(34,197,94,0.12)` |
| `var(--od)` | `colors.orangeDim` | `rgba(245,158,11,0.12)` |
| `var(--pd)` | `colors.purpleDim` | `rgba(167,139,250,0.12)` |
| `var(--bd)` | `colors.blueDim` | `rgba(59,130,246,0.12)` |
| `font-family: var(--fu)` | `typography.*.fontFamily` → `'Outfit'` | UI général |
| `font-family: var(--fc)` | `typography.mono.fontFamily` → `'DM Mono'` | Scores, chiffres |

---

## Structure de dossiers et conventions

```
mobile/src/
  theme/                  ← tokens uniquement, zéro composant
    colors.ts
    typography.ts
    spacing.ts
    index.ts              ← ré-exporte tout
  components/
    atoms/                ← un fichier par atom, index.ts barrel
    molecules/            ← un fichier par molecule, index.ts barrel
    organisms/            ← un fichier par organism, index.ts barrel
  screens/                ← inchangé
```

**Convention de nommage** : `PascalCase.tsx`, nom identique au composant exporté. Pas de suffixe (`-atom`, `-molecule`) — le dossier fait foi.

**Index barrel obligatoire** dans chaque dossier :
```typescript
// components/atoms/index.ts
export { Button } from './Button';
export { Badge } from './Badge';
// ...
```

**Imports dans les screens et organisms** :
```typescript
// ✅ Via barrel — court et stable
import { Button, Badge } from '@/components/atoms';
import { MatchCard, EmptyState } from '@/components/molecules';

// ❌ Chemin direct — fragile si le fichier bouge
import { Button } from '@/components/atoms/Button';
```

**Inventaire complet des composants** : `docs/v2/atomic-design-specifications.md`  
C'est la source de vérité — pas ce skill. Consulter la spec pour savoir quels composants existent, lesquels sont à créer, lesquels sont à extraire d'un screen existant.

---

## Démarrage

Lis le ticket, identifie les composants à créer selon la grille atomic, lis la maquette HTML correspondante, et implémente en appliquant les règles ci-dessus.
