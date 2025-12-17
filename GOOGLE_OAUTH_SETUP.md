# Configuration Google OAuth - Guide Complet

## ⚠️ **IMPORTANT** : Ce que vous devez faire AVANT de tester

L'authentification Google nécessite des credentials depuis Google Cloud Console. Suivez ces étapes :

---

## 📋 Étape 1 : Créer un projet Google Cloud

1. Allez sur https://console.cloud.google.com/
2. Créez un nouveau projet ou sélectionnez-en un existant
3. Notez le **Project ID**

---

## 🔑 Étape 2 : Activer l'API Google Sign-In

1. Dans le menu, allez dans **APIs & Services** > **Library**
2. Recherchez **"Google+ API"** ou **"Google Sign-In API"**
3. Cliquez sur **Enable**

---

## 🎫 Étape 3 : Créer les OAuth 2.0 Credentials

### A. Pour le **Backend (Web)**

1. Allez dans **APIs & Services** > **Credentials**
2. Cliquez sur **Create Credentials** > **OAuth client ID**
3. Sélectionnez **Web application**
4. Configurez :
   - **Name** : PronoApp Backend
   - **Authorized redirect URIs** :
     ```
     http://localhost:3000/api/auth/google/callback
     ```
5. Cliquez sur **Create**
6. **COPIEZ** le **Client ID** et **Client Secret** → Vous en aurez besoin pour le `.env`

### B. Pour **Android**

1. Créez un nouveau **OAuth client ID**
2. Sélectionnez **Android**
3. Vous aurez besoin de :
   - **Package name** : `com.pronoapp.mobile`
   - **SHA-1 certificate fingerprint**

#### Obtenir le SHA-1 :

```bash
# Debug keystore (pour le développement)
cd mobile/android
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

Copiez le **SHA-1** affiché et collez-le dans Google Cloud Console.

### C. Pour **iOS** (optionnel)

1. Créez un nouveau **OAuth client ID**
2. Sélectionnez **iOS**
3. Entrez le **Bundle ID** : `com.pronoapp.mobile`

---

## 📝 Étape 4 : Configurer le fichier `.env`

Ajoutez vos credentials dans `/api/.env` :

```env
# Google OAuth
GOOGLE_CLIENT_ID=VOTRE_CLIENT_ID_WEB.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=VOTRE_CLIENT_SECRET
GOOGLE_CALLBACK_URL=http://localhost:3000/api/auth/google/callback

# Android (optionnel - pour validation serveur)
GOOGLE_ANDROID_CLIENT_ID=VOTRE_CLIENT_ID_ANDROID.apps.googleusercontent.com

# iOS (optionnel)
GOOGLE_IOS_CLIENT_ID=VOTRE_CLIENT_ID_IOS.apps.googleusercontent.com
```

---

## 📱 Étape 5 : Configurer le mobile

Ajoutez dans `mobile/src/config/google.config.ts` :

```typescript
export const GOOGLE_CONFIG = {
  WEB_CLIENT_ID: 'VOTRE_CLIENT_ID_WEB.apps.googleusercontent.com',
  // Android et iOS utiliseront automatiquement leurs propres client IDs
};
```

---

## 🔄 Flux d'authentification

```
Mobile App
  ↓ User clicks "Sign in with Google"
  ↓ Google Sign-In SDK opens
  ↓ User selects account
  ↓ Returns idToken
    ↓ Send idToken to Backend
      ↓ Backend validates with Google
      ↓ Check if user exists in DB
      ↓ Create user if new OR Update existing
      ↓ Generate JWT tokens
    ↓ Return { user, accessToken, refreshToken }
  ↓ Store tokens
  ↓ Navigate to Dashboard
  ✅ User authenticated
```

---

## 🧪 Test en développement

### Backend :
```bash
pnpm api:dev
```

### Mobile (Android) :
```bash
pnpm nx run mobile:run-android
```

### Tester :
1. Lancez l'app
2. Cliquez sur "Continuer avec Google"
3. Sélectionnez un compte Google
4. Vous devriez être authentifié !

---

## ⚠️ Notes importantes

1. **Production** : Changez les redirect URIs pour votre domaine de production
2. **SHA-1** : En production, utilisez le SHA-1 de votre release keystore, pas du debug
3. **Sécurité** : NE COMMITEZ PAS le `.env` avec vos secrets
4. **iOS** : Nécessite des étapes supplémentaires (URL schemes, Info.plist)

---

## 📚 Ressources

- [Google Sign-In pour React Native](https://github.com/react-native-google-signin/google-signin)
- [Google Cloud Console](https://console.cloud.google.com/)
- [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
