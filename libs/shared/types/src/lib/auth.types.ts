export interface User {
  id: string;
  email: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  dateOfBirth?: string | null;
  createdAt?: string;
  role?: 'USER' | 'ADMIN' | 'SUPERADMIN';
  avatarUrl?: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string; // Format: YYYY-MM-DD
}

export interface RegisterResponse {
  verificationRequired: true;
  email: string;
}

export interface VerifyEmailRequest {
  email: string;
  code: string;
}

export const EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED';

// Délai entre deux envois du code de vérification (RESEND_COOLDOWN_MS de l'API).
export const RESEND_COOLDOWN_S = 60;

export interface CheckEmailResponse {
  exists: boolean;
  hasPassword: boolean;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number; // in seconds
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}
