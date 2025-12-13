/**
 * Client API généré automatiquement depuis OpenAPI
 *
 * Pour régénérer après modification du backend :
 * pnpm api:generate-client
 */

import { Api } from './generated/Api';
import { HttpClient } from './generated/http-client';
import { tokenStorage } from '../utils/tokenStorage';
import { API_CONFIG } from '../config/api.config';

// Configuration du client HTTP
const httpClient = new HttpClient({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
});

// Intercepteur pour ajouter le token d'authentification
httpClient.instance.interceptors.request.use(
  async (config) => {
    const token = await tokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercepteur pour gérer le refresh du token
httpClient.instance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Si l'erreur est 401 et qu'on n'a pas déjà essayé de refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = await tokenStorage.getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        // Rafraîchir le token
        const response = await apiClient.authControllerRefresh({
          refreshToken,
        });

        // Mettre à jour les tokens
        if (response.data) {
          const { accessToken, refreshToken: newRefreshToken } = response.data as any;
          await tokenStorage.setAccessToken(accessToken);
          await tokenStorage.setRefreshToken(newRefreshToken);

          // Retry la requête originale avec le nouveau token
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return httpClient.instance(originalRequest);
        }
      } catch (refreshError) {
        // Si le refresh échoue, déconnecter l'utilisateur
        await tokenStorage.clearTokens();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Export du client API
export const apiClient = new Api(httpClient);
