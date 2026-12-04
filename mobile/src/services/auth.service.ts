import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from './api.service';
import { tokenStorage } from '../utils/tokenStorage';
import { API_CONFIG } from '../config/api.config';
import { AVATAR_ID_KEY } from '../contexts/AvatarContext';
import type {
  LoginRequest,
  RegisterRequest,
  RegisterResponse,
  VerifyEmailRequest,
  AuthResponse,
  RefreshTokenResponse,
  User,
} from '@matchflair/shared-types/auth.types';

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
   * Register new user — the account stays unverified until the emailed code is submitted (US-081)
   */
  async register(data: RegisterRequest): Promise<RegisterResponse> {
    return apiService.post<RegisterResponse>(API_CONFIG.ENDPOINTS.AUTH.REGISTER, data);
  }

  /**
   * Submit the emailed code; on success the user is logged in
   */
  async verifyEmail(data: VerifyEmailRequest): Promise<AuthResponse> {
    const response = await apiService.post<AuthResponse>(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL, data);
    await tokenStorage.setTokens(response.accessToken, response.refreshToken, response.user, response.expiresIn);
    return response;
  }

  async resendCode(email: string): Promise<void> {
    await apiService.post(API_CONFIG.ENDPOINTS.AUTH.RESEND_CODE, { email });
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

    await tokenStorage.setTokens(
      response.accessToken,
      response.refreshToken,
      undefined,
      response.expiresIn,
    );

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
