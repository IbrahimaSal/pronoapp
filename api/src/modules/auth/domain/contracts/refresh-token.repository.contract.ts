import { RefreshToken } from "../entities/refresh-token.entity";

/**
 * Contract du repository Refresh Token
 */
export interface RefreshTokenRepositoryContract {
  /**
   * Créer un refresh token
   */
  create(token: RefreshToken): Promise<RefreshToken>;

  /**
   * Trouver un refresh token par son token string
   */
  findByToken(token: string): Promise<RefreshToken | null>;

  /**
   * Trouver tous les tokens d'un utilisateur
   */
  findByUserId(userId: string): Promise<RefreshToken[]>;

  /**
   * Trouver les tokens actifs (non expirés) d'un utilisateur
   */
  findActiveByUserId(userId: string): Promise<RefreshToken[]>;

  /**
   * Supprimer un refresh token
   */
  delete(id: string): Promise<void>;

  /**
   * Supprimer un refresh token par son token string
   */
  deleteByToken(token: string): Promise<void>;

  /**
   * Supprimer tous les tokens d'un utilisateur
   */
  deleteByUserId(userId: string): Promise<void>;

  /**
   * Supprimer les tokens expirés
   */
  deleteExpired(): Promise<void>;

  /**
   * Vérifier si un token existe et est valide
   */
  isValid(token: string): Promise<boolean>;
}

/**
 * Token d'injection pour NestJS
 */
export const REFRESH_TOKEN_REPOSITORY = Symbol('REFRESH_TOKEN_REPOSITORY');