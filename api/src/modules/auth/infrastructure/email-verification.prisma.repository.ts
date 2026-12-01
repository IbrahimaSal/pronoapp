import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  EmailVerificationRecord,
  EmailVerificationRepositoryContract,
} from '../domain/contracts/email-verification.repository.contract';

@Injectable()
export class EmailVerificationPrismaRepository implements EmailVerificationRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async save(record: Omit<EmailVerificationRecord, 'attempts'>): Promise<void> {
    const data = {
      code_hash: record.codeHash,
      expires_at: record.expiresAt,
      sent_at: record.sentAt,
      attempts: 0,
    };
    await this.prisma.email_verification_codes.upsert({
      where: { user_id: record.userId },
      update: data,
      create: { id: randomUUID(), user_id: record.userId, ...data },
    });
  }

  async findByUserId(userId: string): Promise<EmailVerificationRecord | null> {
    const row = await this.prisma.email_verification_codes.findUnique({ where: { user_id: userId } });
    return row
      ? { userId: row.user_id, codeHash: row.code_hash, expiresAt: row.expires_at, attempts: row.attempts, sentAt: row.sent_at }
      : null;
  }

  async incrementAttempts(userId: string): Promise<number> {
    const row = await this.prisma.email_verification_codes.update({
      where: { user_id: userId },
      data: { attempts: { increment: 1 } },
    });
    return row.attempts;
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.prisma.email_verification_codes.deleteMany({ where: { user_id: userId } });
  }
}
