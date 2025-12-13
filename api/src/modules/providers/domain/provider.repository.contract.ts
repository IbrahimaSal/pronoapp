import { UserProvider } from "../entities/providers-entity";


/**
 * Contract du repository Provider (OAuth)
 */
export interface ProviderRepositoryContract {
  /**
   * Créer un provider OAuth pour un utilisateur
   */
  create(provider: UserProvider): Promise<UserProvider>;

  /**
   * Trouver un provider par user ID et provider name
   */
  findByUserAndProvider(
    userId: string,
    provider: string,
  ): Promise<UserProvider | null>;

  /**
   * Trouver tous les providers d'un utilisateur
   */
  findByUserId(userId: string): Promise<UserProvider[]>;

  /**
   * Mettre à jour les tokens d'un provider
   */
  updateTokens(
    userId: string,
    provider: string,
    accessToken?: string,
    refreshToken?: string,
  ): Promise<void>;

  /**
   * Supprimer un provider
   */
  delete(id: string): Promise<void>;

  /**
   * Supprimer tous les providers d'un utilisateur
   */
  deleteByUserId(userId: string): Promise<void>;

  /**
   * Vérifier si un utilisateur a un provider spécifique
   */
  hasProvider(userId: string, provider: string): Promise<boolean>;
}

/**
 * Token d'injection pour NestJS
 */
export const PROVIDER_REPOSITORY = Symbol('PROVIDER_REPOSITORY');