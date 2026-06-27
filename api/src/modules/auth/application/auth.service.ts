import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';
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
   * Authentification Google (via idToken du SDK mobile)
   */
  async googleLogin(idToken: string) {
    try {
      // 1. Valider le token avec Google
      const client = new OAuth2Client(
        this.configService.get('GOOGLE_CLIENT_ID'),
      );

      const ticket = await client.verifyIdToken({
        idToken,
        audience: this.configService.get('GOOGLE_CLIENT_ID'),
      });

      const payload = ticket.getPayload();

      if (!payload || !payload.email) {
        throw new UnauthorizedException('Invalid Google token');
      }

      // 2. Extraire les informations
      const {
        email,
        given_name: firstName,
        family_name: lastName,
        sub: googleId,
      } = payload;

      // 3. Chercher l'utilisateur par email
      let user = await this.userRepository.findByEmail(email);

      // 4. Si l'utilisateur n'existe pas, le créer
      if (!user) {
        // Générer un username unique basé sur l'email
        const username = email.split('@')[0] + '_' + Math.random().toString(36).substring(7);

        user = User.create({
          id: randomUUID(),
          email,
          username,
          firstName: firstName || 'User',
          lastName: lastName || '',
          passwordHash: null, // Pas de mot de passe pour OAuth
          dateOfBirth: new Date('1990-01-01'), // Date par défaut
        });

        await this.userRepository.create(user);
      } else if (user.isSuspended) {
        throw new UnauthorizedException('Votre compte a été suspendu. Contactez un administrateur.');
      }

      // 5. Générer les tokens JWT
      const tokens = await this.generateTokens(user);

      // 6. Retourner la réponse
      return {
        user: user.toJSON(),
        ...tokens,
      };
    } catch (error) {
      console.error('Google login error:', error);
      throw new UnauthorizedException('Failed to authenticate with Google');
    }
  }

  /**
   * Authentification Microsoft (via idToken du SDK mobile)
   */
  async microsoftLogin(idToken: string) {
    try {
      // 1. Décoder le token Microsoft (JWT)
      // Note: En production, il faudrait valider la signature avec les clés publiques Microsoft
      const decodedToken = this.jwtService.decode(idToken) as any;

      if (!decodedToken || !decodedToken.email) {
        throw new UnauthorizedException('Invalid Microsoft token');
      }

      // 2. Extraire les informations du token
      const {
        email,
        given_name: firstName,
        family_name: lastName,
        oid: microsoftId, // Object ID (unique identifier)
        name,
      } = decodedToken;

      // 3. Chercher l'utilisateur par email
      let user = await this.userRepository.findByEmail(email);

      // 4. Si l'utilisateur n'existe pas, le créer
      if (!user) {
        // Générer un username unique basé sur l'email
        const username = email.split('@')[0] + '_' + Math.random().toString(36).substring(7);

        user = User.create({
          id: randomUUID(),
          email,
          username,
          firstName: firstName || (name ? name.split(' ')[0] : 'User'),
          lastName: lastName || (name ? name.split(' ').slice(1).join(' ') : ''),
          passwordHash: null, // Pas de mot de passe pour OAuth
          dateOfBirth: new Date('1990-01-01'), // Date par défaut
        });

        await this.userRepository.create(user);
      } else if (user.isSuspended) {
        throw new UnauthorizedException('Votre compte a été suspendu. Contactez un administrateur.');
      }

      // 5. Générer les tokens JWT
      const tokens = await this.generateTokens(user);

      // 6. Retourner la réponse
      return {
        user: user.toJSON(),
        ...tokens,
      };
    } catch (error) {
      console.error('Microsoft login error:', error);
      throw new UnauthorizedException('Failed to authenticate with Microsoft');
    }
  }

  private async generateTokens(user: User) {
    const payload = {
      sub: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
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