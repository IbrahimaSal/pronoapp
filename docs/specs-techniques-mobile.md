# Spécifications Techniques — Mobile (React Native)

> **Version :** v1 — Mai 2026  
> **Framework :** React Native 0.79 (Hermes engine)  
> **Navigation :** React Navigation 7  
> **Plateforme :** iOS + Android

---

## Table des matières

1. [Architecture](#1-architecture)
2. [Configuration & Environnements](#2-configuration--environnements)
3. [Navigation](#3-navigation)
4. [Écrans (Screens)](#4-écrans-screens)
5. [Services](#5-services)
6. [Types & Interfaces](#6-types--interfaces)
7. [Composants réutilisables](#7-composants-réutilisables)
8. [Hooks](#8-hooks)
9. [Patterns de gestion d'état](#9-patterns-de-gestion-détat)
10. [Temps réel (WebSocket)](#10-temps-réel-websocket)

---

## 1. Architecture

### Stack technique

| Composant | Technologie |
|-----------|-------------|
| Framework | React Native 0.79 |
| Langage | TypeScript |
| Navigation | React Navigation 7 (Stack) |
| Auth storage | AsyncStorage (tokenStorage utility) |
| HTTP | Fetch API via service layer |
| WebSocket | Socket.io client |
| Build iOS | Xcode |
| Build Android | Gradle + React Native CLI |

### Structure des dossiers

```
mobile/src/
├── config/
│   └── api.config.ts         # URLs API (dev/prod)
├── screens/                  # 20 écrans
├── services/                 # Couche d'accès aux données
│   ├── api.service.ts        # Client HTTP de base
│   ├── auth.service.ts
│   ├── events.service.ts
│   ├── leagues.service.ts
│   ├── predictions.service.ts
│   ├── live.service.ts
│   ├── sports.service.ts
│   ├── gamification.service.ts
│   ├── googleAuthService.ts
│   └── tokenStorage.ts
├── types/                    # Interfaces TypeScript
├── components/               # Composants réutilisables
├── hooks/                    # Custom hooks
└── theme/                    # Couleurs, typographie
```

---

## 2. Configuration & Environnements

### Fichier `api.config.ts`

```typescript
const API_BASE_URL = __DEV__
  ? Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api'     // Android emulator → localhost
    : 'http://localhost:3000/api'     // iOS simulator
  : 'http://15.237.90.56/api';       // Production (EC2 Elastic IP)

const LIVE_BASE_URL = __DEV__
  ? Platform.OS === 'android'
    ? 'http://10.0.2.2:3001'
    : 'http://localhost:3001'
  : 'http://15.237.90.56:3001';      // Production data-service
```

| Environnement | API Host | Live Host |
|--------------|---------|-----------|
| Dev iOS | `localhost:3000` | `localhost:3001` |
| Dev Android | `10.0.2.2:3000` | `10.0.2.2:3001` |
| Production | `15.237.90.56` | `15.237.90.56:3001` |

---

## 3. Navigation

### Stack racine (RootStackParamList)

```typescript
type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  AuthChoice: undefined;
  Login: { email?: string };
  Register: { email?: string };
  Dashboard: undefined;           // HomeScreen
  Profile: undefined;
  MyLeagues: undefined;
  CreateLeague: undefined;
  JoinLeague: undefined;
  LeagueDetail: { leagueId: string };
  LeagueMatchday: { leagueId: string; leagueName: string };
  Leaderboard: undefined;
  Results: undefined;
  Live: undefined;
  SportEvents: { sportId: string; sportName: string; sportIcon: string };
  EventDetail: { eventId: string };
  PredictionForm: {
    eventId: string;
    sportSlug: string;
    homeTeam: string;
    awayTeam: string;
  };
};
```

### Flux de navigation

```
Splash
  ├── [authentifié] → Dashboard
  ├── [premier lancement] → Onboarding → AuthChoice
  └── [non auth] → AuthChoice

AuthChoice
  ├── [email existant] → Login
  ├── [nouvel email] → Register
  ├── [Google OAuth] → Dashboard
  └── [Microsoft OAuth] → Dashboard

Dashboard (HomeScreen)
  ├── → LeagueDetail (tap sur une ligue)
  ├── → Live (bottom nav)
  ├── → Results (bottom nav)
  ├── → Leaderboard (bottom nav)
  └── → Profile (bottom nav)

LeagueDetail
  └── → LeagueMatchday

LeagueMatchday
  ├── → EventDetail
  └── → PredictionForm

EventDetail
  └── → PredictionForm

SportEvents (accessible depuis Dashboard/ResultsScreen)
  └── → EventDetail

Bottom navigation (présente sur : Dashboard, Live, Results, Leaderboard, Profile)
```

---

## 4. Écrans (Screens)

### 4.1 SplashScreen

**Fichier :** `screens/SplashScreen.tsx`  
**Route :** `Splash`

| Élément | Détail |
|---------|--------|
| UI | Logo animé (effet néon), ActivityIndicator |
| Logique | Vérifie `authService.isAuthenticated()` + `getCurrentUser()` |
| Navigation | → Dashboard / Onboarding / AuthChoice |
| Erreur | Bouton retry si échec réseau |

---

### 4.2 OnboardingScreen

**Fichier :** `screens/OnboardingScreen.tsx`  
**Route :** `Onboarding`

| Élément | Détail |
|---------|--------|
| UI | FlatList avec 3 slides, pagination indicators, animations spring |
| Logique | Aucun appel API |
| Navigation | → AuthChoice (fin du carousel) |

---

### 4.3 AuthChoiceScreen

**Fichier :** `screens/AuthChoiceScreen.tsx`  
**Route :** `AuthChoice`

| Élément | Détail |
|---------|--------|
| UI | Input email, bouton Google OAuth, bouton Microsoft OAuth (WebView) |
| Services | `authService.checkEmailExists(email)` |
| Navigation | → Login (email existant) / Register (nouvel email) |
| États | Loading pendant la vérification, validation format email |

---

### 4.4 LoginScreen

**Fichier :** `screens/LoginScreen.tsx`  
**Route :** `Login`

| Élément | Détail |
|---------|--------|
| Params | `{ email?: string }` |
| UI | Champs email/password, boutons Google/Apple/Microsoft, modal WebView (Microsoft) |
| Services | `authService.login(email, password)` |
| Navigation | → Dashboard (succès) |
| États | Loading, affichage d'erreur |

---

### 4.5 RegisterScreen

**Fichier :** `screens/RegisterScreen.tsx`  
**Route :** `Register`

| Élément | Détail |
|---------|--------|
| Params | `{ email?: string }` |
| UI | Formulaire complet (prénom, nom, email, pseudo, DOB `YYYY-MM-DD`, mot de passe, confirmation, checkbox CGU), indicateur de force du mot de passe |
| Services | `authService.register(data)` |
| Validation | Force MDP (maj, min, chiffre, 8 chars min), DOB format, CGU obligatoire |
| Navigation | → Dashboard (succès) |

---

### 4.6 HomeScreen (Dashboard)

**Fichier :** `screens/HomeScreen.tsx`  
**Route :** `Dashboard`

| Élément | Détail |
|---------|--------|
| UI | En-tête avec prénom user, section "Mes Ligues" (cards avec statut), bottom nav 5 items |
| Services | `leaguesService.getMyLeagues()`, `eventsService.getMyUpcomingEvents()`, `predictionsService.getMyPredictions()` |
| Statuts de ligue | `LIVE` / `URGENT` / `À_FAIRE` / `À_JOUR` |
| Navigation | → LeagueDetail (tap ligue), → Live / Results / Leaderboard / Profile (bottom nav) |
| États | Loading, liste vide |

---

### 4.7 ProfileScreen

**Fichier :** `screens/ProfileScreen.tsx`  
**Route :** `Profile`

| Élément | Détail |
|---------|--------|
| UI | Cercle avatar (initiales), nom/pseudo/email, badge "membre depuis", sections Paramètres + Compte |
| Services | `tokenStorage.getUser()` |
| Actions | Déconnexion (alert confirmation) → AuthChoice |
| États | Loading avec ActivityIndicator |

---

### 4.8 SportEventsScreen

**Fichier :** `screens/SportEventsScreen.tsx`  
**Route :** `SportEvents`

| Élément | Détail |
|---------|--------|
| Params | `{ sportId, sportName, sportIcon }` |
| UI | Onglets compétitions (horizontal scroll), dropdown saison, liste events avec badges statut |
| Services | `eventsService.getEvents(filters)` |
| Navigation | → EventDetail (tap sur un match) |
| États | Loading, liste vide, erreur |

---

### 4.9 EventDetailScreen

**Fichier :** `screens/EventDetailScreen.tsx`  
**Route :** `EventDetail`

| Élément | Détail |
|---------|--------|
| Params | `{ eventId: string }` |
| UI | Compétition/saison, card équipes + date + statut, section cotes (1/X/2), card "Mon pronostic", CTA pronostiquer |
| Services | `eventsService.getEventDetail(eventId)`, `liveService.subscribeToMatch()` |
| Live | Abonnement WebSocket au score, mis à jour sans rechargement |
| Navigation | → PredictionForm `{ eventId, sportSlug, homeTeam, awayTeam }` |
| Cleanup | Désabonnement WebSocket au unmount |

---

### 4.10 PredictionFormScreen

**Fichier :** `screens/PredictionFormScreen.tsx`  
**Route :** `PredictionForm`

| Élément | Détail |
|---------|--------|
| Params | `{ eventId, sportSlug, homeTeam, awayTeam }` |
| UI | Header + back, composant `PredictionFormFactory` (formulaire adaptatif par sport) |
| Services | `predictionsService.createPrediction(eventId, prediction)` |
| Formulaires | Football, Basketball, Tennis, Rugby (champs différents par sport) |
| États | Loading soumission, alert succès/erreur |

---

### 4.11 MyLeaguesScreen

**Fichier :** `screens/MyLeaguesScreen.tsx`  
**Route :** `MyLeagues`

| Élément | Détail |
|---------|--------|
| UI | Boutons Créer/Rejoindre, liste de ligues (avatar, nom, description, badge PUBLIC/PRIVÉ, code invitation) |
| Services | `leaguesService.getMyLeagues()` |
| Navigation | → CreateLeague / JoinLeague / LeagueDetail |
| États | Loading, liste vide |

---

### 4.12 CreateLeagueScreen

**Fichier :** `screens/CreateLeagueScreen.tsx`  
**Route :** `CreateLeague`

| Élément | Détail |
|---------|--------|
| UI | Formulaire (nom, description, type PRIVÉ/PUBLIC, max membres), onglets sport, multi-sélection compétitions (checkboxes), badge compteur sélectionné |
| Services | `leaguesService.createLeague(data)` |
| Navigation | → MyLeagues (succès) |
| États | Validation formulaire, loading création |

---

### 4.13 JoinLeagueScreen

**Fichier :** `screens/JoinLeagueScreen.tsx`  
**Route :** `JoinLeague`

| Élément | Détail |
|---------|--------|
| UI | Input code invitation (8 chars max, forcé en majuscules) |
| Services | `leaguesService.joinLeague(code)` |
| Navigation | → MyLeagues (succès) |
| États | Validation 8 chars, loading, erreur (code invalide, ligue pleine) |

---

### 4.14 LeagueDetailScreen

**Fichier :** `screens/LeagueDetailScreen.tsx`  
**Route :** `LeagueDetail`

| Élément | Détail |
|---------|--------|
| Params | `{ leagueId: string }` |
| UI | Card infos ligue (type, membres, code), section Compétitions + modal édition (admin), classement avec couleurs or/argent/bronze, bouton quitter/supprimer |
| Services | `leaguesService.getLeagueDetail(leagueId)` |
| Différences rôle | Admin : peut modifier compétitions, supprimer. Membre : peut quitter |
| Navigation | → LeagueMatchday |
| États | Loading, modal édition compétitions |

---

### 4.15 LeagueMatchdayScreen

**Fichier :** `screens/LeagueMatchdayScreen.tsx`  
**Route :** `LeagueMatchday`

| Élément | Détail |
|---------|--------|
| Params | `{ leagueId, leagueName }` |
| UI | Onglets journées (scroll horizontal + indicateur LIVE), FlatList events groupés par journée/round/semaine, EventCard (badge sport, score live, équipes, bouton "Pronostiquer" + temps restant) |
| Services | `leaguesService.getLeagueDetail()`, `eventsService.getEvents(filters)`, `liveService.getLiveEvents()` |
| Navigation | → EventDetail / PredictionForm |
| États | Loading, liste vide |

---

### 4.16 LeaderboardScreen

**Fichier :** `screens/LeaderboardScreen.tsx`  
**Route :** `Leaderboard`

| Élément | Détail |
|---------|--------|
| UI | Onglets GLOBAL / SPORT / COMPÉTITION, entrées du classement (rang couleur, avatar initiale, pseudo, pronostics corrects/total, points), bottom nav |
| Services | `gamificationService.getLeaderboard(scope, scopeId?, page?, limit?)` |
| Navigation | Bottom nav |
| États | Scopes différents, pagination, loading |

---

### 4.17 ResultsScreen

**Fichier :** `screens/ResultsScreen.tsx`  
**Route :** `Results`

| Élément | Détail |
|---------|--------|
| UI | Double couche : liste compétitions → détail compétition avec SectionList (groupé par journée/date), toggle terminés/à venir, MatchCard (couleur accent par sport, badge score pour terminés) |
| Services | `eventsService.getResults(filters)`, `eventsService.getCompetitions(sport)` |
| Navigation | Bottom nav |
| États | Sélection compétition, toggle filtre, pagination (skip/limit) |

---

### 4.18 LiveScreen

**Fichier :** `screens/LiveScreen.tsx`  
**Route :** `Live`

| Élément | Détail |
|---------|--------|
| UI | En-tête avec point rouge LIVE, chips filtres sport (Tous/Football/Basketball/Tennis), groupes de compétitions avec matchs live, badge minute/LIVE, scores en direct |
| Services | `liveService.getLiveEvents(sport)` |
| Refresh | Auto-refresh toutes les 30 secondes |
| Navigation | Bottom nav |
| États | Filtrage par sport, live score updates |

---

## 5. Services

### 5.1 api.service.ts

Client HTTP de base avec gestion des tokens.

```typescript
class ApiService {
  get<T>(url: string): Promise<T>
  post<T>(url: string, data: any): Promise<T>
  put<T>(url: string, data: any): Promise<T>
  delete<T>(url: string): Promise<T>
}
```

**Intercepteurs :**
- Request : Injecte `Authorization: Bearer <accessToken>`
- Response 401 : Tentative de refresh token automatique, sinon logout

---

### 5.2 auth.service.ts

```typescript
login(email: string, password: string): Promise<AuthResponse>
register(data: RegisterData): Promise<AuthResponse>
refreshToken(): Promise<AuthResponse>
logout(): Promise<void>
logoutAll(): Promise<void>
getCurrentUser(): Promise<User>
isAuthenticated(): Promise<boolean>
getStoredUser(): User | null
checkEmailExists(email: string): Promise<{ exists: boolean }>
```

---

### 5.3 events.service.ts

```typescript
getUpcomingEvents(limit?: number): Promise<Event[]>
getEvents(filters?: EventFilters): Promise<Event[]>
getResults(filters?: ResultFilters): Promise<Event[]>
getCompetitions(sport?: string): Promise<Competition[]>
getMyUpcomingEvents(limit?: number): Promise<Event[]>
getEventDetail(eventId: string): Promise<EventDetail>
```

---

### 5.4 predictions.service.ts

```typescript
createPrediction(eventId: string, prediction: Record<string, any>): Promise<Prediction>
getMyPredictions(filters?: PredictionFilters): Promise<Prediction[]>
```

---

### 5.5 live.service.ts

```typescript
connect(): void                  // Connecte Socket.io à data-service
subscribeToMatch(
  fixtureId: string,
  onScore: (data: LiveScore) => void
): void
unsubscribeFromMatch(fixtureId: string): void
getLiveEvents(sport?: string): Promise<LiveEvent[]>  // REST polling fallback
disconnect(): void
```

**Événements Socket.io écoutés :** `snapshot`, `update`  
**Événements Socket.io émis :** `subscribe`, `unsubscribe`, `ping`

---

### 5.6 leagues.service.ts

```typescript
createLeague(data: CreateLeagueData): Promise<League>
joinLeague(code: string): Promise<League>
getMyLeagues(): Promise<League[]>
getLeagueDetail(leagueId: string): Promise<LeagueDetail>
getLeaderboard(leagueId: string): Promise<LeagueMember[]>
leaveLeague(leagueId: string): Promise<void>
deleteLeague(leagueId: string): Promise<void>
getAvailableCompetitions(): Promise<Competition[]>
updateCompetitions(leagueId: string, competitionIds: string[]): Promise<Competition[]>
```

---

### 5.7 gamification.service.ts

```typescript
getLeaderboard(
  scope: 'GLOBAL' | 'SPORT' | 'COMPETITION',
  scopeId?: string,
  page?: number,
  limit?: number
): Promise<LeaderboardEntry[]>
getAllBadges(): Promise<Badge[]>
getMyBadges(): Promise<Badge[]>
```

---

### 5.8 tokenStorage.ts

Wrapper AsyncStorage pour la persistance des tokens.

```typescript
getUser(): Promise<User | null>
setUser(user: User): Promise<void>
getToken(): Promise<string | null>
setToken(token: string): Promise<void>
getRefreshToken(): Promise<string | null>
setRefreshToken(token: string): Promise<void>
removeToken(): Promise<void>
clear(): Promise<void>
```

---

### 5.9 sports.service.ts

```typescript
getSports(): Promise<Sport[]>
getSportBySlug(slug: string): Promise<Sport>
getCompetitions(): Promise<Competition[]>
getCompetition(id: string): Promise<Competition>
getSeasons(): Promise<Season[]>
```

---

## 6. Types & Interfaces

### Auth

```typescript
interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  avatarUrl?: string;
  xp: number;
  level: number;
  createdAt: string;
}

interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
```

### Events

```typescript
type FixtureStatus = 'SCHEDULED' | 'LIVE' | 'FINISHED' | 'CANCELLED' | 'POSTPONED' | 'SUSPENDED';

interface EventDetail {
  id: string;
  externalId: string;
  sport: { slug: string };
  competition: { id: string; name: string; country: string; logo: string };
  home: { name: string; logo: string; score: number | null };
  away: { name: string; logo: string; score: number | null };
  scheduledAt: string;
  status: FixtureStatus;
  minute?: string;
  period?: string;
  matchday?: number;
  round?: string;
  odds?: EventOdds;
}

interface EventOdds {
  home: number;
  draw: number;
  away: number;
}
```

### Predictions

```typescript
// Football / Basketball / Rugby
interface ScorePrediction {
  homeScore: number;
  awayScore: number;
}

// Tennis
interface TennisPrediction {
  sets: Array<{ home: number; away: number }>;
}

interface Prediction {
  id: string;
  fixtureId: string;
  leagueId?: string;
  prediction: Record<string, any>;
  pointsEarned?: number;
  breakdown?: Record<string, { points: number; detail: string }>;
  createdAt: string;
}
```

### Leagues

```typescript
type LeagueType = 'PUBLIC' | 'PRIVATE';
type LeagueRole = 'ADMIN' | 'MEMBER';

interface League {
  id: string;
  name: string;
  description?: string;
  type: LeagueType;
  inviteCode: string;
  maxMembers?: number;
  isActive: boolean;
  createdAt: string;
}

interface LeagueMember {
  id: string;
  userId: string;
  username: string;
  role: LeagueRole;
  totalPoints: number;
  rank: number;
  joinedAt: string;
}
```

### Gamification

```typescript
type BadgeRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
type RankingScope = 'GLOBAL' | 'SPORT' | 'COMPETITION';

interface Badge {
  id: string;
  name: string;
  description: string;
  iconUrl?: string;
  sportSlug?: string;
  rarity: BadgeRarity;
  unlockedAt?: string;
}

interface LeaderboardEntry {
  rank: number;
  user: { id: string; username: string; avatarUrl?: string; level: number };
  totalPoints: number;
  predictionsCount: number;
  correctPredictions: number;
}
```

---

## 7. Composants réutilisables

| Composant | Usage |
|-----------|-------|
| `BottomNavBar` | Barre de navigation persistante (5 items) |
| `EventCard` | Card d'un match dans les listes (badges sport/statut, scores, bouton pronostiquer) |
| `MatchCard` | Variante compacte pour Results |
| `CompetitionGroup` | Groupe de matches par compétition (LiveScreen) |
| `PredictionFormFactory` | Formulaire adaptatif par sportSlug |
| `LeaderboardEntry` | Ligne de classement (rang coloré, stats) |
| `BadgeCard` | Card de badge (rareté, icône) |
| `LoadingScreen` | Écran de chargement standardisé |

---

## 8. Hooks

| Hook | Usage |
|------|-------|
| `useAuth` | État d'authentification global |
| `useLiveScore` | Abonnement WebSocket à un fixture |
| `useLeagues` | Chargement et gestion des ligues |
| `usePrediction` | Soumission de pronostic |

---

## 9. Patterns de gestion d'état

L'application utilise **React local state uniquement** (pas de Redux/Zustand) :

```typescript
// Pattern standard dans chaque écran
const [data, setData] = useState<T | null>(null);
const [loading, setLoading] = useState(true);
const [error, setError] = useState<string | null>(null);

useEffect(() => {
  service.getData()
    .then(setData)
    .catch(e => setError(e.message))
    .finally(() => setLoading(false));
}, []);
```

**Pas de store global :** chaque écran est responsable de son propre état. Les données partagées (user connecté) sont lues depuis `tokenStorage`.

---

## 10. Temps réel (WebSocket)

### Connexion

```typescript
// live.service.ts — se connecte au data-service
const socket = io(`${LIVE_BASE_URL}/live`, {
  transports: ['websocket'],
});
```

### Abonnement dans EventDetailScreen

```typescript
useEffect(() => {
  liveService.connect();
  liveService.subscribeToMatch(eventId, (liveScore) => {
    setScore(liveScore);
  });

  return () => {
    liveService.unsubscribeFromMatch(eventId);
  };
}, [eventId]);
```

### Fallback polling (LiveScreen)

Si WebSocket non disponible, `LiveScreen` utilise un polling REST toutes les 30 secondes via `liveService.getLiveEvents(sport)`.

### Événements reçus

| Événement | Action |
|-----------|--------|
| `snapshot` | Initialise le score affiché |
| `update` | Met à jour le score en temps réel |
| `update` avec `event: 'MATCH_FINISHED'` | Recharge les données du match |
