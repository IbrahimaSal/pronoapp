import { API_CONFIG } from '../config/api.config';
import { tokenStorage } from '../utils/tokenStorage';
import { navigateToAuth } from '../utils/navigationRef';
import type { ApiError } from '@matchflair/shared-types/auth.types';

// Endpoints qui ne doivent JAMAIS déclencher un refresh
const NO_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
];

// Un seul refresh en vol à la fois — les autres attendent
let refreshPromise: Promise<string> | null = null;

async function getValidAccessToken(): Promise<string | null> {
  const [accessToken, expiresAt] = await Promise.all([
    tokenStorage.getAccessToken(),
    tokenStorage.getExpiresAt(),
  ]);

  if (!accessToken) return null;

  // Refresh proactif : si < 60s avant expiry
  const needsRefresh = expiresAt && Date.now() > expiresAt - 60_000;
  if (!needsRefresh) return accessToken;

  return performRefresh();
}

async function performRefresh(): Promise<string | null> {
  // No session to expire: redirecting would yank the user off the Login/Register screens.
  if (!(await tokenStorage.getRefreshToken())) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) throw new Error('no_refresh_token');

      const res = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.REFRESH}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) throw new Error('refresh_failed');

      const data = await res.json();
      await tokenStorage.setTokens(data.accessToken, data.refreshToken, undefined, data.expiresIn);
      return data.accessToken as string;
    })().finally(() => { refreshPromise = null; });
  }

  try {
    return await refreshPromise;
  } catch {
    await tokenStorage.clearTokens();
    navigateToAuth();
    return null;
  }
}

export class ApiService {
  private baseUrl: string;
  private timeout: number;

  constructor() {
    this.baseUrl = API_CONFIG.BASE_URL;
    this.timeout = API_CONFIG.TIMEOUT;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    const isAuthEndpoint = NO_REFRESH_PATHS.some(p => endpoint.includes(p));

    try {
      const token = isAuthEndpoint
        ? await tokenStorage.getAccessToken()
        : await getValidAccessToken();

      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...options.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Refresh réactif sur 401 (token révoqué côté serveur)
      if (response.status === 401 && !isAuthEndpoint) {
        const newToken = await performRefresh();
        if (!newToken) throw { statusCode: 401, message: 'Session expirée' } as ApiError;

        const retryResponse = await fetch(`${this.baseUrl}${endpoint}`, {
          ...options,
          headers: { ...headers, Authorization: `Bearer ${newToken}` },
          signal: controller.signal,
        });

        if (!retryResponse.ok) {
          throw await this.handleError(retryResponse);
        }
        if (retryResponse.status === 204) return {} as T;
        return retryResponse.json();
      }

      if (!response.ok) throw await this.handleError(response);
      if (response.status === 204) return {} as T;
      return response.json();

    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw { statusCode: 0, message: 'Request timeout' } as ApiError;
      }
      throw error;
    }
  }

  private async handleError(response: Response): Promise<ApiError> {
    let errorMessage = 'Une erreur est survenue';
    let errorDetails: any = {};
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
      errorDetails = errorData;
    } catch { /* default message */ }
    return {
      message: errorMessage,
      statusCode: response.status,
      error: errorDetails.error || response.statusText,
    };
  }

  async get<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  async post<T>(endpoint: string, data?: any, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'POST', body: data ? JSON.stringify(data) : undefined });
  }

  async put<T>(endpoint: string, data?: any, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body: data ? JSON.stringify(data) : undefined });
  }

  async patch<T>(endpoint: string, data?: any, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'PATCH', body: data ? JSON.stringify(data) : undefined });
  }

  async delete<T>(endpoint: string, options?: RequestInit): Promise<T> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }
}

export const apiService = new ApiService();
