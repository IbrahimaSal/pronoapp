export interface EmailVerificationRecord {
  userId: string;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  sentAt: Date;
}

/**
 * Contract du repository des codes de vérification d'email (US-081) — un code actif par utilisateur
 */
export interface EmailVerificationRepositoryContract {
  /** Remplace le code de l'utilisateur (compteur d'essais remis à zéro). */
  save(record: Omit<EmailVerificationRecord, 'attempts'>): Promise<void>;

  findByUserId(userId: string): Promise<EmailVerificationRecord | null>;

  /** Retourne le nouveau nombre d'essais. */
  incrementAttempts(userId: string): Promise<number>;

  deleteByUserId(userId: string): Promise<void>;
}

export const EMAIL_VERIFICATION_REPOSITORY = Symbol('EMAIL_VERIFICATION_REPOSITORY');
