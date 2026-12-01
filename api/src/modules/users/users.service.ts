import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, UserRepositoryContract } from './domain/contracts/user.repository.contract';
import { CheckEmailResponseDto } from './dto/check-email.response.dto';

/**
 * Users Service - Application Layer
 * 
 * Responsabilités:
 * - Orchestrer les appels au repository
 * - Logique métier simple (pas de use case nécessaire pour CRUD basique)
 * - Formater les réponses pour les controllers
 */
@Injectable()
export class UsersService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryContract,
  ) {}


  /**
   * Trouver un utilisateur par ID
   * Query simple - appel direct au repository
   */
  async findById(id: string): Promise<any> {
    const user = await this.userRepository.findById(id);
    return user ? user.toJSON() : null;
  }

  /**
   * Trouver un utilisateur par email
   * Query simple - appel direct au repository
   */
  async findByEmail(email: string): Promise<any> {
    const user = await this.userRepository.findByEmail(email);
    return user ? user.toJSON() : null;
  }

  /**
   * Trouver un utilisateur par username
   * Query simple - appel direct au repository
   */
  async findByUsername(username: string): Promise<any> {
    const user = await this.userRepository.findByUsername(username);
    return user ? user.toJSON() : null;
  }

  /**
   * Mettre à jour un utilisateur
   * Action simple - appel direct au repository
   * (Si la logique devient complexe, créer un use case)
   */
  async update(id: string, data: {
    username?: string;
    firstName?: string;
    lastName?: string;
    dateOfBirth?: Date;
  }): Promise<any> {
    if (data.username) {
      const existing = await this.userRepository.findByUsername(data.username);
      if (existing && existing.toJSON().id !== id) {
        throw new ConflictException('Ce pseudo est déjà utilisé');
      }
    }
    const user = await this.userRepository.update(id, data);
    return user.toJSON();
  }

  /**
   * Supprimer un utilisateur
   */
  async remove(id: string): Promise<void> {
    await this.userRepository.delete(id);
  }

  /**
   * Vérifier si un email existe
   */
  async existsByEmail(email: string): Promise<boolean> {
    return this.userRepository.existsByEmail(email);
  }

  /**
   * Existence d'un compte et présence d'un mot de passe (false pour un compte créé via Google)
   */
  async checkEmail(email: string): Promise<CheckEmailResponseDto> {
    const user = await this.userRepository.findByEmailWithPassword(email);
    return { exists: !!user, hasPassword: !!user?.hasPassword() };
  }

  /**
   * Vérifier si un username existe
   */
  async existsByUsername(username: string): Promise<boolean> {
    return this.userRepository.existsByUsername(username);
  }
}