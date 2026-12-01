import { BadRequestException, HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { User } from '../../users/domain/entities/user.entity';
import { USER_REPOSITORY, UserRepositoryContract } from '../../users/domain/contracts/user.repository.contract';
import {
  EMAIL_VERIFICATION_REPOSITORY,
  EmailVerificationRepositoryContract,
} from '../domain/contracts/email-verification.repository.contract';
import { MAIL_SENDER, MailSenderContract } from '../domain/contracts/mail-sender.contract';
import {
  checkCode,
  CODE_TTL_MS,
  generateCode,
  hashCode,
  MAX_ATTEMPTS,
  resendWaitSeconds,
} from '../domain/verification-code';

export const CODE_WRONG = 'Code incorrect';
export const CODE_EXPIRED = 'Code expiré, demandez un nouveau code';
export const CODE_LOCKED = 'Trop d\'essais, demandez un nouveau code';

/**
 * US-081 — Preuve de propriété de l'email par code à 6 chiffres
 */
@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryContract,
    @Inject(EMAIL_VERIFICATION_REPOSITORY) private readonly codes: EmailVerificationRepositoryContract,
    @Inject(MAIL_SENDER) private readonly mail: MailSenderContract,
  ) {}

  async sendCode(user: User): Promise<void> {
    const code = generateCode();
    const now = new Date();
    await this.codes.save({
      userId: user.id,
      codeHash: hashCode(user.id, code),
      expiresAt: new Date(now.getTime() + CODE_TTL_MS),
      sentAt: now,
    });
    await this.mail.send({
      to: user.email,
      subject: `Votre code PronoApp : ${code}`,
      text: `Votre code de vérification est ${code}. Il expire dans 15 minutes. Si vous n'avez pas demandé ce code, ignorez cet email.`,
    });
    this.logger.log(`verification code sent to user ${user.id}`);
  }

  /** Login of an unverified account: send a code unless one was sent during the cooldown. */
  async sendCodeIfDue(user: User): Promise<void> {
    const current = await this.codes.findByUserId(user.id);
    if (current && resendWaitSeconds(current.sentAt, new Date()) > 0) return;
    await this.sendCode(user);
  }

  /** Unknown or already verified emails are ignored silently (no account enumeration). */
  async resend(email: string): Promise<void> {
    const user = await this.users.findByEmailWithPassword(email);
    if (!user || user.isEmailVerified() || !user.hasPassword()) return;

    const current = await this.codes.findByUserId(user.id);
    const wait = current ? resendWaitSeconds(current.sentAt, new Date()) : 0;
    if (wait > 0) {
      throw new HttpException({ message: `Renvoyer dans ${wait} s`, retryAfter: wait }, HttpStatus.TOO_MANY_REQUESTS);
    }
    await this.sendCode(user);
  }

  async verify(email: string, code: string): Promise<User> {
    const user = await this.users.findByEmailWithPassword(email);
    const stored = user && !user.isEmailVerified() ? await this.codes.findByUserId(user.id) : null;
    if (!user || !stored) throw new BadRequestException(CODE_WRONG);

    switch (checkCode(stored, user.id, code, new Date())) {
      case 'locked':
        throw new BadRequestException(CODE_LOCKED);
      case 'expired':
        throw new BadRequestException(CODE_EXPIRED);
      case 'wrong': {
        const attempts = await this.codes.incrementAttempts(user.id);
        throw new BadRequestException(attempts >= MAX_ATTEMPTS ? CODE_LOCKED : CODE_WRONG);
      }
    }

    await this.users.markEmailVerified(user.id);
    await this.codes.deleteByUserId(user.id);
    return (await this.users.findById(user.id)) as User;
  }
}
