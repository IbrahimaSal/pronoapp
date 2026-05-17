import { Inject, Injectable, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User } from '../../../users/domain/entities/user.entity';
import { UserRepositoryContract, USER_REPOSITORY } from '../../../users/domain/contracts/user.repository.contract';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { PROVIDER_REPOSITORY, ProviderRepositoryContract } from '../../../providers/domain/provider.repository.contract';
import { UserProvider } from '../../../providers/entities/providers-entity';

/**
 * Use Case: Inscrire un nouvel utilisateur
 * 
 * Input:
 * - email
 * - username
 * - password
 * - firstName
 * - lastName
 * - dateOfBirth
 * 
 * Output:
 * - User créé (sans password)
 * 
 * Business Rules:
 * - Email doit être unique
 * - Username doit être unique
 * - Password doit être hashé
 * - Créer un provider "email" automatiquement
 */
@Injectable()
export class RegisterUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryContract,
    @Inject(PROVIDER_REPOSITORY)
    private readonly providerRepository: ProviderRepositoryContract,
    private readonly configService: ConfigService,
  ) {}

  async execute(input: {
    email: string;
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    dateOfBirth: Date;
  }): Promise<User> {
    const superadminEmail = this.configService.get<string>('SUPERADMIN_EMAIL');
    if (superadminEmail && input.email.toLowerCase() === superadminEmail.toLowerCase()) {
      throw new ConflictException('Cet email est déjà utilisé');
    }

    // 1. Vérifier si l'email existe déjà
    const emailExists = await this.userRepository.existsByEmail(input.email);
    if (emailExists) {
      throw new ConflictException('Cet email est déjà utilisé');
    }

    // 2. Vérifier si le username existe déjà
    const usernameExists = await this.userRepository.existsByUsername(input.username);
    if (usernameExists) {
      throw new ConflictException('Ce nom d\'utilisateur est déjà pris');
    }

    // 3. Hasher le mot de passe
    const passwordHash = await bcrypt.hash(input.password, 10);

    // 4. Créer l'entité User
    const user = User.create({
      id: randomUUID(),
      email: input.email,
      username: input.username,
      firstName: input.firstName,
      lastName: input.lastName,
      dateOfBirth: input.dateOfBirth,
      passwordHash,
    });

    // 5. Persister l'utilisateur
    const createdUser = await this.userRepository.create(user);

    // 6. Créer le provider "email" automatiquement
    const emailProvider = UserProvider.create({
      id: randomUUID(),
      userId: createdUser.id,
      provider: 'email',
    });
    await this.providerRepository.create(emailProvider);

    // 7. Retourner l'utilisateur sans le password
    return createdUser;
  }
}