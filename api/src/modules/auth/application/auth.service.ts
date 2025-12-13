import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { RegisterUserUseCase } from './use-cases/register-user.use-case';
import { LoginUserUseCase } from './use-cases/login-user.use-case';
import { RefreshTokenUseCase } from './use-cases/refresh-token.use-case';
import { RefreshTokenRepositoryContract, REFRESH_TOKEN_REPOSITORY } from '../domain/contracts/refresh-token.repository.contract';
import { UserRepositoryContract, USER_REPOSITORY } from '../../users/domain/contracts/user.repository.contract';
import { randomUUID } from 'crypto';
import { RefreshToken } from '../domain/entities/refresh-token.entity';
import { User } from '../../users/domain/entities/user.entity';

/**
 * Service Auth - Orchestrateur
 * 
 * Responsabilités:
 * - Appelle les use cases
 * - Génère les JWT tokens
 * - Gère les refresh tokens
 * - Formate les réponses pour les controllers
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: RefreshTokenRepositoryContract,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryContract,
  ) {}

  /**
   * Inscrire un nouvel utilisateur
   */
  async register(input: {
    email: string;
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    dateOfBirth: Date;
  }) {
    // 1. Exécuter le use case
    const user = await this.registerUserUseCase.execute(input);

    // 2. Générer les tokens JWT
    const tokens = await this.generateTokens(user);

    // 3. Retourner la réponse formatée
    return {
      user: user.toJSON(),
      ...tokens,
    };
  }

  /**
   * Connecter un utilisateur
   */
  async login(input: { email: string; password: string }) {
    // 1. Exécuter le use case
    const user = await this.loginUserUseCase.execute(input);

    // 2. Générer les tokens JWT
    const tokens = await this.generateTokens(user);

    // 3. Retourner la réponse formatée
    return {
      user: user.toJSON(),
      ...tokens,
    };
  }

  /**
   * Rafraîchir l'access token
   */
  async refreshToken(refreshToken: string) {
    // 1. Exécuter le use case
    const { user, oldTokenId } = await this.refreshTokenUseCase.execute({
      refreshToken,
    });

    // 2. Supprimer l'ancien refresh token (rotation)
    await this.refreshTokenRepository.delete(oldTokenId);

    // 3. Générer de nouveaux tokens
    const tokens = await this.generateTokens(user);

    // 4. Retourner la réponse formatée
    return {
      user: user.toJSON(),
      ...tokens,
    };
  }

  /**
   * Déconnexion (supprimer le refresh token)
   */
  async logout(refreshToken: string) {
    await this.refreshTokenRepository.deleteByToken(refreshToken);
  }

  /**
   * Déconnexion de tous les appareils
   */
  async logoutAll(userId: string) {
    await this.refreshTokenRepository.deleteByUserId(userId);
  }

  /**
   * Obtenir l'utilisateur connecté (Query simple)
   */
  async getCurrentUser(userId: string) {
    const user = await this.userRepository.findById(userId);
    return user ? user.toJSON() : null;
  }

  /**
   * Générer access token + refresh token
   */
  private async generateTokens(user: User) {
    // Payload JWT
    const payload = {
      sub: user.id,
      email: user.email,
      username: user.username,
    };

    // Access Token (court, 15min)
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: this.configService.get('JWT_EXPIRATION', '15m'),
    });

    // Refresh Token (long, 7 jours)
    const refreshTokenString = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRATION', '7d'),
    });

    // Persister le refresh token en DB
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 jours

    const refreshToken = RefreshToken.create({
      id: randomUUID(),
      userId: user.id,
      token: refreshTokenString,
      expiresAt,
    });

    await this.refreshTokenRepository.create(refreshToken);

    return {
      accessToken,
      refreshToken: refreshTokenString,
      expiresIn: 900, // 15 minutes en secondes
    };
  }

  /**
   * Valider un JWT (utilisé par les guards)
   */
  async validateToken(token: string) {
    try {
      const payload = this.jwtService.verify(token, {
        secret: this.configService.get('JWT_SECRET'),
      });
      return payload;
    } catch (error) {
      return null;
    }
  }
}