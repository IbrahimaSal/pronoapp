# Utilisation du Client API Généré (OpenAPI)

## 🎯 Concept

Le client API TypeScript est généré **automatiquement** depuis la spécification OpenAPI de votre backend NestJS. Cela garantit que votre frontend et backend sont toujours synchronisés.

## 🔄 Générer le client

Après chaque modification du backend (nouveaux endpoints, changements de DTOs, etc.) :

```bash
pnpm api:generate-client
```

Cette commande va :
1. Récupérer la spec OpenAPI depuis `http://localhost:3000/api-docs-json`
2. Générer les fichiers TypeScript dans `mobile/src/api/generated/`
3. Créer les types, DTOs et méthodes HTTP

## 📁 Fichiers générés

```
mobile/src/api/generated/
├── Api.ts              # Classe principale avec toutes les méthodes
├── data-contracts.ts   # Types TypeScript (DTOs)
└── http-client.ts      # Client HTTP (Axios)
```

## 🚀 Utilisation dans votre app

### Méthode 1 : Utiliser le client configuré (Recommandé)

```typescript
import { apiClient } from '../api/client';

// Login
const response = await apiClient.authControllerLogin({
  email: 'user@example.com',
  password: 'Password123!',
});

// Register
const registerResponse = await apiClient.authControllerRegister({
  email: 'new@example.com',
  username: 'newuser',
  password: 'Password123!',
  firstName: 'John',
  lastName: 'Doe',
  dateOfBirth: '1990-01-15',
});

// Get current user (avec auth automatique)
const user = await apiClient.authControllerGetCurrentUser();
```

### Méthode 2 : Utiliser directement les types

```typescript
import type { LoginDto, RegisterDto } from '../api/generated/data-contracts';

const credentials: LoginDto = {
  email: 'user@example.com',
  password: 'Password123!',
};
```

## ✨ Avantages

### 1. **Type Safety**
```typescript
// ❌ Erreur TypeScript si mauvais type
await apiClient.authControllerLogin({
  email: 'test@example.com',
  password: 123, // ❌ Error: Type 'number' is not assignable to type 'string'
});

// ✅ Bon type
await apiClient.authControllerLogin({
  email: 'test@example.com',
  password: 'Password123!',
});
```

### 2. **Auto-complétion**
Votre IDE vous suggère automatiquement :
- Tous les endpoints disponibles
- Les paramètres requis et optionnels
- Les types de retour

### 3. **Toujours synchronisé**
- Modifiez votre backend → Relancez `pnpm api:generate-client`
- Les changements sont immédiatement reflétés dans le frontend
- Plus de décalage entre backend et frontend

### 4. **Documentation intégrée**
Les commentaires JSDoc sont générés depuis les décorateurs Swagger :

```typescript
/**
 * @tags Authentication
 * @name AuthControllerLogin
 * @summary Se connecter
 * @request POST:/api/auth/login
 */
authControllerLogin = (data: LoginDto, params: RequestParams = {}) => ...
```

## 🔧 Configuration avancée

### Personnaliser le client HTTP

Vous pouvez modifier `mobile/src/api/client.ts` pour :
- Ajouter des intercepteurs personnalisés
- Gérer les erreurs globalement
- Ajouter des headers personnalisés

### Exemple avec gestion d'erreur personnalisée

```typescript
httpClient.instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 403) {
      // Rediriger vers login
      navigation.navigate('Login');
    }
    return Promise.reject(error);
  }
);
```

## 📚 Documentation Swagger

Consultez la documentation interactive Swagger :
```
http://localhost:3000/api-docs
```

## 🔄 Workflow recommandé

1. **Développer le backend** - Ajouter un endpoint dans NestJS
2. **Documenter avec Swagger** - Utiliser `@ApiOperation`, `@ApiResponse`, etc.
3. **Générer le client** - `pnpm api:generate-client`
4. **Utiliser dans l'app** - Import et utilisation type-safe
5. **Commit** - Commiter les fichiers générés (optionnel, voir ci-dessous)

## ⚠️ Fichiers générés et Git

**Option 1 : Commiter les fichiers générés (Recommandé)**
- ✅ Autres devs n'ont pas besoin de lancer le backend
- ✅ Build CI/CD plus simple
- ❌ Plus de conflits Git potentiels

**Option 2 : Ne pas commiter (ajouter au .gitignore)**
- ✅ Moins de conflits
- ❌ Chaque dev doit lancer le backend et générer
- ❌ CI/CD doit lancer le backend

```bash
# .gitignore (si vous choisissez l'option 2)
mobile/src/api/generated/
```

## 🎓 Exemple complet dans un composant

```typescript
import React, { useState } from 'react';
import { View, Button } from 'react-native';
import { apiClient } from '../api/client';
import type { LoginDto } from '../api/generated/data-contracts';

export const LoginExample = () => {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const credentials: LoginDto = {
        email: 'user@example.com',
        password: 'Password123!',
      };

      const response = await apiClient.authControllerLogin(credentials);
      console.log('Logged in:', response.data);
    } catch (error) {
      console.error('Login failed:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View>
      <Button title="Login" onPress={handleLogin} disabled={loading} />
    </View>
  );
};
```
