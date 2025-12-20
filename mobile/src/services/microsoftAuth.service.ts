import { PublicClientApplication } from 'react-native-msal';
import { MICROSOFT_CONFIG } from '../config/microsoft.config';
import { apiService } from './api.service';
import { tokenStorage } from '../utils/tokenStorage';
import { API_CONFIG } from '../config/api.config';
import type { AuthResponse } from '../types/auth.types';

/**
 * Service d'authentification Microsoft
 */
export class MicrosoftAuthService {
  private pca: PublicClientApplication | null = null;
  private initialized = false;

  /**
   * Initialiser MSAL
   */
  async initialize() {
    if (this.initialized && this.pca) return;

    try {
      this.pca = await PublicClientApplication.createPublicClientApplication({
        clientId: MICROSOFT_CONFIG.CLIENT_ID,
        authority: MICROSOFT_CONFIG.AUTHORITY,
        redirectUri: MICROSOFT_CONFIG.REDIRECT_URI,
      });

      this.initialized = true;
      console.log('[MicrosoftAuth] MSAL initialized');
    } catch (error) {
      console.error('[MicrosoftAuth] Initialization error:', error);
      throw error;
    }
  }

  /**
   * Se connecter avec Microsoft
   */
  async signIn(): Promise<AuthResponse> {
    try {
      // 1. S'assurer que MSAL est initialisé
      await this.initialize();

      if (!this.pca) {
        throw new Error('MSAL not initialized');
      }

      // 2. Lancer le processus de connexion Microsoft
      const result = await this.pca.acquireToken({
        scopes: MICROSOFT_CONFIG.scopes,
      });

      console.log('[MicrosoftAuth] User signed in:', result.account.username);

      // 3. Récupérer l'idToken
      const idToken = result.idToken;

      if (!idToken) {
        throw new Error('No idToken received from Microsoft');
      }

      // 4. Envoyer l'idToken au backend pour validation
      const response = await apiService.post<AuthResponse>(
        `${API_CONFIG.ENDPOINTS.AUTH.LOGIN.replace('/login', '')}/microsoft`,
        { idToken }
      );

      // 5. Stocker les tokens et user
      await tokenStorage.setTokens(
        response.accessToken,
        response.refreshToken,
        response.user
      );

      return response;
    } catch (error) {
      this.handleError(error);
      throw error;
    }
  }

  /**
   * Se déconnecter de Microsoft
   */
  async signOut() {
    try {
      if (!this.pca) {
        await this.initialize();
      }

      const accounts = await this.pca!.getAccounts();

      if (accounts.length > 0) {
        await this.pca!.removeAccount(accounts[0]);
      }

      console.log('[MicrosoftAuth] User signed out');
    } catch (error) {
      console.error('[MicrosoftAuth] Sign out error:', error);
    }
  }

  /**
   * Vérifier si l'utilisateur est déjà connecté
   */
  async isSignedIn(): Promise<boolean> {
    try {
      if (!this.pca) {
        await this.initialize();
      }

      const accounts = await this.pca!.getAccounts();
      return accounts.length > 0;
    } catch (error) {
      console.error('[MicrosoftAuth] isSignedIn error:', error);
      return false;
    }
  }

  /**
   * Gérer les erreurs Microsoft
   */
  private handleError(error: any) {
    console.error('[MicrosoftAuth] Error:', error);

    if (error.errorCode) {
      switch (error.errorCode) {
        case 'user_cancelled':
          throw new Error('Connexion annulée');

        case 'no_network':
          throw new Error('Aucune connexion réseau');

        case 'authentication_failed':
          throw new Error('Échec de l\'authentification');

        default:
          throw new Error('Erreur lors de la connexion avec Microsoft');
      }
    } else {
      throw new Error('Erreur inconnue lors de la connexion');
    }
  }
}

export const microsoftAuthService = new MicrosoftAuthService();
