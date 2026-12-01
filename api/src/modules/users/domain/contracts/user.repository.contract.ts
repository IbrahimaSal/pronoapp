import { User } from '../entities/user.entity';

/**
 * Contract du repository User
 * Définit les méthodes que l'infrastructure doit implémenter
 */
export interface UserRepositoryContract {
  /**
   * Créer un utilisateur
   */
  create(user: User): Promise<User>;

  /**
   * Trouver un utilisateur par ID
   */
  findById(id: string): Promise<User | null>;

  /**
   * Trouver un utilisateur par email
   */
  findByEmail(email: string): Promise<User | null>;

  /**
   * Trouver un utilisateur par email avec password (pour login)
   */
  findByEmailWithPassword(email: string): Promise<User | null>;

  /**
   * Trouver un utilisateur par username
   */
  findByUsername(username: string): Promise<User | null>;

  /**
   * Vérifier si un email existe déjà
   */
  existsByEmail(email: string): Promise<boolean>;

  /**
   * Vérifier si un username existe déjà
   */
  existsByUsername(username: string): Promise<boolean>;

  /**
   * Mettre à jour un utilisateur
   */
  update(id: string, data: Partial<User>): Promise<User>;

  /**
   * Supprimer un utilisateur
   */
  delete(id: string): Promise<void>;

  /**
   * Marquer l'email comme vérifié (US-081)
   */
  markEmailVerified(id: string): Promise<void>;
}

/**
 * Token d'injection pour NestJS
 */
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');