import { Inject, Injectable, ConflictException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { User } from '../../../users/domain/entities/user.entity';
import { UserRepositoryContract, USER_REPOSITORY } from '../../../users/domain/contracts/user.repository.contract';
import { generateUsername } from '../../../users/domain/generate-username';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { PROVIDER_REPOSITORY, ProviderRepositoryContract } from '../../../providers/domain/provider.repository.contract';
import { UserProvider } from '../../../providers/entities/providers-entity';

/**
 * Use Case: Inscrire un nouvel utilisateur
 * 
 * Input:
 * - email
 * - password
 * - username, firstName, lastName, dateOfBirth (optionnels — pseudo généré depuis l'email si absent)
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
    password: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    dateOfBirth?: Date;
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

    // 2. Vérifier le username choisi, ou en générer un libre
    const username = input.username ?? (await this.generateFreeUsername(input.email));
    if (input.username && (await this.userRepository.existsByUsername(input.username))) {
      throw new ConflictException('Ce nom d\'utilisateur est déjà pris');
    }

    // 3. Hasher le mot de passe
    const passwordHash = await bcrypt.hash(input.password, 10);

    // 4. Créer l'entité User
    const user = User.create({
      id: randomUUID(),
      email: input.email,
      username,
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

  private async generateFreeUsername(email: string): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateUsername(email);
      if (!(await this.userRepository.existsByUsername(candidate))) return candidate;
    }
    throw new ConflictException('Impossible de générer un nom d\'utilisateur, réessayez');
  }
}