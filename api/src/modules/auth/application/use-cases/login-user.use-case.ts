import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { UserRepositoryContract, USER_REPOSITORY } from '../../../users/domain/contracts/user.repository.contract';
import * as bcrypt from 'bcrypt';
import { User } from '../../../users/domain/entities/user.entity';

/**
 * Use Case: Connecter un utilisateur
 * 
 * Input:
 * - email
 * - password
 * 
 * Output:
 * - User (si credentials valides)
 * 
 * Business Rules:
 * - Email doit exister
 * - Password doit correspondre
 * - Utilisateur doit avoir un password (pas OAuth uniquement)
 */
@Injectable()
export class LoginUserUseCase {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryContract,
  ) {}

  async execute(input: {
    email: string;
    password: string;
  }): Promise<User> {
    // 1. Trouver l'utilisateur par email (avec password)
    const user = await this.userRepository.findByEmailWithPassword(input.email);

    if (!user) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    // 2. Vérifier que l'utilisateur a un password (pas OAuth uniquement)
    if (!user.passwordHash) {
      throw new UnauthorizedException(
        'Cet email est lié à un compte OAuth. Utilisez Google, Apple ou Microsoft pour vous connecter.',
      );
    }

    // 3. Vérifier le mot de passe
    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    if (user.isSuspended) {
      throw new UnauthorizedException('Votre compte a été suspendu. Contactez un administrateur.');
    }

    return user;
  }
}