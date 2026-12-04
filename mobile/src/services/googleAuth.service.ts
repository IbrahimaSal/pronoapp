import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import { GOOGLE_CONFIG } from '../config/google.config';
import { apiService } from './api.service';
import { tokenStorage } from '../utils/tokenStorage';
import { API_CONFIG } from '../config/api.config';
import type { AuthResponse } from '@matchflair/shared-types/auth.types';

/**
 * Service d'authentification Google
 */
export class GoogleAuthService {
  private initialized = false;

  /**
   * Initialiser le SDK Google Sign-In
   */
  async initialize() {
    if (this.initialized) return;

    try {
      GoogleSignin.configure({
        webClientId: GOOGLE_CONFIG.WEB_CLIENT_ID,
        iosClientId: GOOGLE_CONFIG.IOS_CLIENT_ID,
        offlineAccess: false,
      });

      this.initialized = true;
      console.log('[GoogleAuth] SDK initialized');
    } catch (error) {
      console.error('[GoogleAuth] Initialization error:', error);
      throw error;
    }
  }

  /**
   * Se connecter avec Google
   */
  async signIn(): Promise<AuthResponse> {
    try {
      // 1. S'assurer que le SDK est initialisé
      await this.initialize();

      // 2. Vérifier si Google Play Services est disponible
      await GoogleSignin.hasPlayServices();

      // 3. Lancer le processus de connexion Google
      const userInfo = await GoogleSignin.signIn();

      console.log('[GoogleAuth] User signed in:', userInfo.data?.user.email);

      // 4. Récupérer l'idToken
      const idToken = userInfo.data?.idToken;

      if (!idToken) {
        throw new Error('No idToken received from Google');
      }

      // 5. Envoyer l'idToken au backend pour validation
      const response = await apiService.post<AuthResponse>(
        `${API_CONFIG.ENDPOINTS.AUTH.LOGIN.replace('/login', '')}/google`,
        { idToken }
      );

      // 6. Stocker les tokens et user
      await tokenStorage.setTokens(
        response.accessToken,
        response.refreshToken,
        response.user,
        response.expiresIn
      );

      return response;
    } catch (error) {
      this.handleError(error);
      throw error;
    }
  }

  /**
   * Se déconnecter de Google
   */
  async signOut() {
    try {
      await this.initialize();
      await GoogleSignin.signOut();
      console.log('[GoogleAuth] User signed out');
    } catch (error) {
      console.error('[GoogleAuth] Sign out error:', error);
    }
  }

  /**
   * Vérifier si l'utilisateur est déjà connecté
   */
  async isSignedIn(): Promise<boolean> {
    try {
      return await GoogleSignin.isSignedIn();
    } catch (error) {
      console.error('[GoogleAuth] isSignedIn error:', error);
      return false;
    }
  }

  /**
   * Gérer les erreurs Google Sign-In
   */
  private handleError(error: any) {
    if (isErrorWithCode(error)) {
      switch (error.code) {
        case statusCodes.SIGN_IN_CANCELLED:
          console.log('[GoogleAuth] User cancelled sign in');
          throw new Error('Connexion annulée');

        case statusCodes.IN_PROGRESS:
          console.log('[GoogleAuth] Sign in already in progress');
          throw new Error('Connexion en cours...');

        case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
          console.log('[GoogleAuth] Play Services not available');
          throw new Error('Google Play Services non disponible');

        default:
          console.error('[GoogleAuth] Unknown error:', error);
          throw new Error('Erreur lors de la connexion avec Google');
      }
    } else {
      console.error('[GoogleAuth] Non-coded error:', error);
      throw new Error('Erreur inconnue lors de la connexion');
    }
  }
}

export const googleAuthService = new GoogleAuthService();
