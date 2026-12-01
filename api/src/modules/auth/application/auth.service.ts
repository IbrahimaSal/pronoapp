import { ForbiddenException, Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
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
import { generateUsername } from '../../users/domain/generate-username';
import { EmailVerificationService } from './email-verification.service';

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
  private readonly logger = new Logger(AuthService.name);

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
    private readonly emailVerification: EmailVerificationService,
  ) {}

  /**
   * Inscrire un nouvel utilisateur
   */
  async register(input: {
    email: string;
    password: string;
    username?: string;
    firstName?: string;
    lastName?: string;
    dateOfBirth?: Date;
  }) {
    // 1. Créer le compte (non vérifié : aucun jeton tant que le code n'est pas validé — US-081)
    const user = await this.registerUserUseCase.execute(input);

    // 2. Envoyer le code ; en cas d'échec le compte existe, l'utilisateur pourra « Renvoyer le code »
    try {
      await this.emailVerification.sendCode(user);
    } catch (err: any) {
      this.logger.error(`verification email failed for user ${user.id}: ${err.message}`);
    }

    return { verificationRequired: true, email: user.email };
  }

  /**
   * Valider le code reçu par email puis connecter l'utilisateur (US-081)
   */
  async verifyEmail(input: { email: string; code: string }) {
    const user = await this.emailVerification.verify(input.email, input.code);
    const tokens = await this.generateTokens(user);
    return { user: user.toJSON(), ...tokens };
  }

  async resendVerificationCode(email: string) {
    await this.emailVerification.resend(email);
    return { message: 'Nouveau code envoyé' };
  }

  /**
   * Connecter un utilisateur
   */
  async login(input: { email: string; password: string }) {
    // 1. Exécuter le use case
    const user = await this.loginUserUseCase.execute(input);

    // Compte non vérifié : nouveau code (hors délai de renvoi), pas de jetons — US-081
    if (!user.isEmailVerified()) {
      await this.emailVerification.sendCodeIfDue(user).catch((err) =>
        this.logger.error(`verification email failed for user ${user.id}: ${err.message}`),
      );
      throw new ForbiddenException({ message: 'Email non vérifié', error: 'EMAIL_NOT_VERIFIED' });
    }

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
        user = User.create({
          id: randomUUID(),
          email,
          username: generateUsername(email),
          firstName: firstName || null,
          lastName: lastName || null,
          passwordHash: null, // Pas de mot de passe pour OAuth
          emailVerifiedAt: new Date(), // adresse garantie par le fournisseur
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
        user = User.create({
          id: randomUUID(),
          email,
          username: generateUsername(email),
          firstName: firstName || (name ? name.split(' ')[0] : null),
          lastName: lastName || (name ? name.split(' ').slice(1).join(' ') || null : null),
          passwordHash: null, // Pas de mot de passe pour OAuth
          emailVerifiedAt: new Date(), // adresse garantie par le fournisseur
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

    // Access Token (1h30)
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: this.configService.get('JWT_EXPIRATION', '2h'),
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
      expiresIn: 7200, // 2 heures en secondes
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