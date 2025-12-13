# Authentication Mobile - Documentation

Ce document décrit l'intégration de l'authentification entre le backend API et l'application mobile React Native.

## 📋 Structure des fichiers

```
mobile/src/
├── config/
│   └── api.config.ts          # Configuration de l'API (BASE_URL, endpoints)
├── services/
│   ├── api.service.ts         # Service HTTP générique
│   └── auth.service.ts        # Service d'authentification
├── types/
│   └── auth.types.ts          # Types TypeScript pour l'authentification
├── utils/
│   └── tokenStorage.ts        # Gestion du stockage des tokens
└── screens/
    ├── LoginScreen.tsx        # Écran de connexion
    └── RegisterScreen.tsx     # Écran d'inscription
```

## 🔧 Configuration

### 1. Configuration de l'API

Modifier `mobile/src/config/api.config.ts` pour définir l'URL de votre API :

```typescript
export const API_CONFIG = {
  BASE_URL: __DEV__
    ? 'http://localhost:3000'          // Development
    : 'https://api.pronoapp.com',      // Production
  // ...
};
```

**Important :** Pour Android en développement, utilisez `http://10.0.2.2:3000` au lieu de `localhost:3000`

## 🔐 Fonctionnalités implémentées

### Services disponibles

#### AuthService (`auth.service.ts`)

- **login(credentials)** - Connexion utilisateur
- **register(data)** - Inscription nouveau utilisateur
- **refreshToken()** - Rafraîchir le token d'accès
- **logout()** - Déconnexion
- **logoutAll()** - Déconnexion de tous les appareils
- **getCurrentUser()** - Récupérer l'utilisateur connecté
- **isAuthenticated()** - Vérifier si l'utilisateur est connecté
- **getStoredUser()** - Récupérer l'utilisateur stocké localement

### Stockage sécurisé

Le module `tokenStorage.ts` utilise **AsyncStorage** de React Native pour stocker :
- Access Token
- Refresh Token
- Données utilisateur

## 📱 Écrans d'authentification

### LoginScreen

**Champs :**
- Email (validation)
- Mot de passe

**Fonctionnalités :**
- Validation du formulaire
- Gestion d'erreurs
- État de chargement
- Navigation vers Register
- OAuth (TODO: Google, Apple, Microsoft)

### RegisterScreen

**Champs :**
- Pseudo (username) - 3-50 caractères, alphanumériques + underscore
- Email (validation)
- Prénom
- Nom
- Date de naissance (format YYYY-MM-DD)
- Mot de passe - min 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre
- Confirmation mot de passe
- Acceptation des CGU

**Validations :**
- Tous les champs sont obligatoires
- Format email valide
- Pseudo : 3-50 caractères, lettres, chiffres, underscore uniquement
- Mot de passe : min 8 caractères avec majuscule, minuscule et chiffre
- Correspondance des mots de passe
- Format de date YYYY-MM-DD
- Acceptation des conditions requise

## 🔄 Flux d'authentification

### Connexion
1. L'utilisateur saisit email + mot de passe
2. Validation côté client
3. Appel API `POST /auth/login`
4. Stockage des tokens (access + refresh) et données utilisateur
5. Navigation vers Dashboard

### Inscription
1. L'utilisateur remplit le formulaire
2. Validation complète côté client
3. Appel API `POST /auth/register`
4. Stockage automatique des tokens et données utilisateur
5. Navigation vers Dashboard

### Rafraîchissement du token
1. Détection d'un token expiré (401)
2. Appel API `POST /auth/refresh` avec le refresh token
3. Mise à jour des tokens stockés
4. Nouvelle tentative de la requête initiale

## 🎯 Utilisation dans le code

### Exemple de connexion

```typescript
import { authService } from '../services/auth.service';

const handleLogin = async () => {
  try {
    const response = await authService.login({
      email: 'user@example.com',
      password: 'Password123!'
    });

    console.log('User:', response.user);
    // Navigation vers Dashboard
  } catch (error) {
    console.error('Login error:', error);
  }
};
```

### Exemple d'inscription

```typescript
import { authService } from '../services/auth.service';

const handleRegister = async () => {
  try {
    const response = await authService.register({
      username: 'johndoe',
      email: 'john@example.com',
      firstName: 'John',
      lastName: 'Doe',
      dateOfBirth: '1990-01-15',
      password: 'Password123!'
    });

    console.log('User registered:', response.user);
  } catch (error) {
    console.error('Registration error:', error);
  }
};
```

### Vérifier l'authentification

```typescript
const isAuth = await authService.isAuthenticated();
if (isAuth) {
  const user = await authService.getStoredUser();
  console.log('Logged in as:', user);
}
```

## 🚀 Prochaines étapes

### À faire
- [ ] Implémenter OAuth (Google, Apple, Microsoft)
- [ ] Ajouter un écran "Mot de passe oublié"
- [ ] Implémenter l'auto-refresh des tokens
- [ ] Ajouter un Context React pour l'état d'authentification global
- [ ] Gérer la persistance de session au redémarrage de l'app
- [ ] Ajouter des tests unitaires
- [ ] Implémenter un intercepteur pour gérer automatiquement le refresh token

### Recommandations
- Utiliser React Context ou Redux pour gérer l'état d'authentification globalement
- Implémenter un AuthGuard pour protéger les routes nécessitant une authentification
- Ajouter un refresh automatique du token avant expiration

## 📝 Notes importantes

1. **Sécurité :** AsyncStorage n'est pas chiffré par défaut. Pour une sécurité accrue en production, considérer :
   - react-native-keychain (pour iOS/Android)
   - react-native-encrypted-storage

2. **Backend URL :** Pensez à mettre à jour l'URL de l'API dans `api.config.ts` selon votre environnement

3. **Navigation :** Les écrans utilisent actuellement `navigation.navigate('Dashboard' as never)`. Adaptez selon votre configuration de navigation.

4. **Gestion d'erreurs :** Les erreurs API sont affichées via `Alert.alert()` et dans un composant d'erreur visuel

## 🔗 Correspondance API Backend

Les endpoints backend (de la branche WIP-CLAUDE) :

- `POST /auth/register` → Inscription
- `POST /auth/login` → Connexion
- `POST /auth/refresh` → Rafraîchir le token
- `POST /auth/logout` → Déconnexion
- `POST /auth/logout-all` → Déconnexion de tous les appareils
- `GET /auth/me` → Obtenir l'utilisateur connecté

Tous ces endpoints sont déjà intégrés dans `auth.service.ts`.
