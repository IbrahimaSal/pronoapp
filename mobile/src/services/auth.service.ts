import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from './api.service';
import { tokenStorage } from '../utils/tokenStorage';
import { API_CONFIG } from '../config/api.config';
import { AVATAR_ID_KEY } from '../contexts/AvatarContext';
import type {
  LoginRequest,
  RegisterRequest,
  AuthResponse,
  RefreshTokenResponse,
  User,
} from '../types/auth.types';

export class AuthService {
  /**
   * Login user
   */
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await apiService.post<AuthResponse>(
      API_CONFIG.ENDPOINTS.AUTH.LOGIN,
      credentials
    );

    // Store tokens and user
    await tokenStorage.setTokens(
      response.accessToken,
      response.refreshToken,
      response.user,
      response.expiresIn
    );

    return response;
  }

  /**
   * Register new user
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await apiService.post<AuthResponse>(
      API_CONFIG.ENDPOINTS.AUTH.REGISTER,
      data
    );

    // Store tokens and user
    await tokenStorage.setTokens(
      response.accessToken,
      response.refreshToken,
      response.user,
      response.expiresIn
    );

    return response;
  }

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<RefreshTokenResponse> {
    const refreshToken = await tokenStorage.getRefreshToken();

    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    const response = await apiService.post<RefreshTokenResponse>(
      API_CONFIG.ENDPOINTS.AUTH.REFRESH,
      { refreshToken }
    );

    // Update tokens
    await tokenStorage.setAccessToken(response.accessToken);
    await tokenStorage.setRefreshToken(response.refreshToken);

    return response;
  }

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    try {
      const refreshToken = await tokenStorage.getRefreshToken();

      if (refreshToken) {
        await apiService.post(API_CONFIG.ENDPOINTS.AUTH.LOGOUT, {
          refreshToken,
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await tokenStorage.clearTokens();
      await AsyncStorage.removeItem(AVATAR_ID_KEY);
    }
  }

  /**
   * Logout from all devices
   */
  async logoutAll(): Promise<void> {
    try {
      await apiService.post(API_CONFIG.ENDPOINTS.AUTH.LOGOUT_ALL);
    } catch (error) {
      console.error('Logout all error:', error);
    } finally {
      await tokenStorage.clearTokens();
      await AsyncStorage.removeItem(AVATAR_ID_KEY);
    }
  }

  /**
   * Get current user
   */
  async getCurrentUser(): Promise<User> {
    return await apiService.get<User>(API_CONFIG.ENDPOINTS.AUTH.ME);
  }

  async updateAvatar(avatarId: string | null): Promise<void> {
    await apiService.patch(API_CONFIG.ENDPOINTS.AUTH.UPDATE_ME, { avatarUrl: avatarId });
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const accessToken = await tokenStorage.getAccessToken();
    return !!accessToken;
  }

  /**
   * Get stored user
   */
  async getStoredUser(): Promise<User | null> {
    return await tokenStorage.getUser();
  }
}

export const authService = new AuthService();
