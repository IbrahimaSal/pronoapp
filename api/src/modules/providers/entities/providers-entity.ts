/**
 * Entité User Provider (OAuth)
 */
export class UserProvider {
    constructor(
      public readonly id: string,
      public readonly userId: string,
      public readonly provider: string,
      public readonly accessToken: string | null,
      public readonly refreshToken: string | null,
      public readonly createdAt: Date,
    ) {}
  
    /**
     * Créer un nouveau provider OAuth
     */
    static create(data: {
      id: string;
      userId: string;
      provider: string;
      accessToken?: string;
      refreshToken?: string;
    }): UserProvider {
      return new UserProvider(
        data.id,
        data.userId,
        data.provider,
        data.accessToken || null,
        data.refreshToken || null,
        new Date(),
      );
    }
  
    /**
     * Reconstituer depuis la DB
     */
    static fromPersistence(data: {
      id: string;
      user_id: string;
      provider: string;
      access_token: string | null;
      refresh_token: string | null;
      created_at: Date;
    }): UserProvider {
      return new UserProvider(
        data.id,
        data.user_id,
        data.provider,
        data.access_token,
        data.refresh_token,
        data.created_at,
      );
    }
  
    /**
     * Vérifier si c'est un provider spécifique
     */
    isProvider(providerName: string): boolean {
      return this.provider.toLowerCase() === providerName.toLowerCase();
    }
  
    /**
     * Obtenir le type de provider
     */
    getProviderType(): 'google' | 'apple' | 'microsoft' | 'email' | 'unknown' {
      const provider = this.provider.toLowerCase();
      if (['google', 'apple', 'microsoft', 'email'].includes(provider)) {
        return provider as 'google' | 'apple' | 'microsoft' | 'email';
      }
      return 'unknown';
    }
  }