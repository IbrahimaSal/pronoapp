import { apiService } from './api.service';
import { tokenStorage } from '../utils/tokenStorage';
import { API_CONFIG } from '../config/api.config';
import { MICROSOFT_CONFIG } from '../config/microsoft.config';
import type { AuthResponse } from '@matchflair/shared-types/auth.types';

/**
 * Service d'authentification Microsoft via WebView
 * Utilise le flux OAuth 2.0 Implicit Grant pour obtenir un ID Token
 */
export class MicrosoftAuthWebViewService {
  /**
   * Construire l'URL d'authentification Microsoft
   */
  getAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: MICROSOFT_CONFIG.CLIENT_ID,
      response_type: 'id_token',
      redirect_uri: MICROSOFT_CONFIG.REDIRECT_URI,
      response_mode: 'fragment',
      scope: MICROSOFT_CONFIG.scopes.join(' '),
      nonce: this.generateNonce(),
      state: this.generateState(),
    });

    return `${MICROSOFT_CONFIG.AUTHORITY}/oauth2/v2.0/authorize?${params.toString()}`;
  }

  /**
   * Extraire l'ID Token depuis l'URL de redirection
   */
  extractTokenFromUrl(url: string): string | null {
    try {
      // L'URL de redirection contient le token dans le fragment (après #)
      // Format: msauth.com.pronoapp://auth#id_token=...&state=...

      // Vérifier si c'est notre redirect URI
      if (!url.startsWith(MICROSOFT_CONFIG.REDIRECT_URI)) {
        return null;
      }

      // Extraire le fragment (partie après #)
      const fragmentIndex = url.indexOf('#');
      if (fragmentIndex === -1) {
        return null;
      }

      const fragment = url.substring(fragmentIndex + 1);
      const params = new URLSearchParams(fragment);

      const idToken = params.get('id_token');
      const error = params.get('error');

      if (error) {
        throw new Error(params.get('error_description') || 'Erreur lors de la connexion');
      }

      return idToken;
    } catch (error) {
      console.error('[MicrosoftAuthWebView] Token extraction error:', error);
      throw error;
    }
  }

  /**
   * Se connecter avec Microsoft
   * Cette méthode doit être appelée après avoir obtenu l'idToken depuis le WebView
   */
  async signIn(idToken: string): Promise<AuthResponse> {
    try {
      console.log('[MicrosoftAuthWebView] Sending token to backend...');

      // Envoyer l'idToken au backend pour validation
      const response = await apiService.post<AuthResponse>(
        `${API_CONFIG.ENDPOINTS.AUTH.LOGIN.replace('/login', '')}/microsoft`,
        { idToken }
      );

      // Stocker les tokens et user
      await tokenStorage.setTokens(
        response.accessToken,
        response.refreshToken,
        response.user,
        response.expiresIn
      );

      console.log('[MicrosoftAuthWebView] User signed in:', response.user.email);

      return response;
    } catch (error) {
      console.error('[MicrosoftAuthWebView] Sign in error:', error);
      throw new Error('Échec de la connexion avec Microsoft');
    }
  }

  /**
   * Générer un nonce aléatoire pour la sécurité
   */
  private generateNonce(): string {
    return Math.random().toString(36).substring(2, 15) +
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Générer un state aléatoire pour la sécurité
   */
  private generateState(): string {
    return Math.random().toString(36).substring(2, 15) +
           Math.random().toString(36).substring(2, 15);
  }
}

export const microsoftAuthWebViewService = new MicrosoftAuthWebViewService();
