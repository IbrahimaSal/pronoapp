import { createHash, randomInt } from 'crypto';

export const CODE_TTL_MS = 15 * 60_000;
export const RESEND_COOLDOWN_MS = 60_000;
export const MAX_ATTEMPTS = 5;

export type CodeCheck = 'ok' | 'wrong' | 'expired' | 'locked';

export interface StoredCode {
  codeHash: string;
  expiresAt: Date;
  attempts: number;
}

export function generateCode(random: (max: number) => number = randomInt): string {
  return String(random(1_000_000)).padStart(6, '0');
}

/** Salted with the user id so two accounts with the same code never share a hash. */
export function hashCode(userId: string, code: string): string {
  return createHash('sha256').update(`${userId}:${code}`).digest('hex');
}

export function checkCode(stored: StoredCode, userId: string, code: string, now: Date): CodeCheck {
  if (stored.attempts >= MAX_ATTEMPTS) return 'locked';
  if (now > stored.expiresAt) return 'expired';
  return hashCode(userId, code) === stored.codeHash ? 'ok' : 'wrong';
}

/** Seconds left before a new code may be sent (0 = allowed). */
export function resendWaitSeconds(sentAt: Date, now: Date): number {
  return Math.max(0, Math.ceil((sentAt.getTime() + RESEND_COOLDOWN_MS - now.getTime()) / 1000));
}
