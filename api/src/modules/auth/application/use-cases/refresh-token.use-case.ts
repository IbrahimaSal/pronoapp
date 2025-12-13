import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { User } from '../../../users/domain/entities/user.entity';
import { UserRepositoryContract, USER_REPOSITORY } from '../../../users/domain/contracts/user.repository.contract';
import { RefreshTokenRepositoryContract, REFRESH_TOKEN_REPOSITORY } from '../../domain/contracts/refresh-token.repository.contract';
import { RefreshToken } from '../../domain/entities/refresh-token.entity';

/**
 * Use Case: Rafraîchir l'access token avec un refresh token
 * 
 * Input:
 * - refreshToken (string)
 * 
 * Output:
 * - User (pour générer un nouveau JWT)
 * - Ancien refresh token supprimé
 * 
 * Business Rules:
 * - Refresh token doit exister
 * - Refresh token ne doit pas être expiré
 * - Utilisateur associé doit exister
 * - Ancien refresh token est supprimé (rotation)
 */
@Injectable()
export class RefreshTokenUseCase {
  constructor(
    @Inject(REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: RefreshTokenRepositoryContract,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryContract,
  ) {}

  async execute(input: {
    refreshToken: string;
  }): Promise<{ user: User; oldTokenId: string }> {
    // 1. Trouver le refresh token
    const tokenEntity = await this.refreshTokenRepository.findByToken(
      input.refreshToken,
    );

    if (!tokenEntity) {
      throw new UnauthorizedException('Refresh token invalide ou expiré');
    }

    // 2. Vérifier que le token n'est pas expiré
    if (tokenEntity.isExpired()) {
      // Supprimer le token expiré
      await this.refreshTokenRepository.delete(tokenEntity.id);
      throw new UnauthorizedException('Refresh token expiré');
    }

    // 3. Récupérer l'utilisateur
    const user = await this.userRepository.findById(tokenEntity.userId);

    if (!user) {
      throw new UnauthorizedException('Utilisateur non trouvé');
    }

    // 4. Retourner l'utilisateur et l'ID du token à supprimer
    // (Le service auth va créer un nouveau refresh token et supprimer l'ancien)
    return {
      user,
      oldTokenId: tokenEntity.id,
    };
  }
}