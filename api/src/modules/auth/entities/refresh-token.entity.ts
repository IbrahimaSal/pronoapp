/**
 * Entité Refresh Token du domaine
 */
export class RefreshToken {
    constructor(
      public readonly id: string,
      public readonly userId: string,
      public readonly token: string,
      public readonly expiresAt: Date,
      public readonly createdAt: Date,
    ) {}
  
    /**
     * Créer un nouveau refresh token
     */
    static create(data: {
      id: string;
      userId: string;
      token: string;
      expiresAt: Date;
    }): RefreshToken {
      return new RefreshToken(
        data.id,
        data.userId,
        data.token,
        data.expiresAt,
        new Date(),
      );
    }
  
    /**
     * Reconstituer depuis la DB
     */
    static fromPersistence(data: {
      id: string;
      user_id: string;
      token: string;
      expires_at: Date;
      created_at: Date;
    }): RefreshToken {
      return new RefreshToken(
        data.id,
        data.user_id,
        data.token,
        data.expires_at,
        data.created_at,
      );
    }
  
    /**
     * Vérifier si le token est expiré
     */
    isExpired(): boolean {
      return new Date() > this.expiresAt;
    }
  
    /**
     * Vérifier si le token est valide
     */
    isValid(): boolean {
      return !this.isExpired();
    }
  }