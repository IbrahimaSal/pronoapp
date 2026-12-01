import { Injectable } from '@nestjs/common';
import { UserRepositoryContract } from '../domain/contracts/user.repository.contract';
import { User } from '../domain/entities/user.entity';
import { PrismaService } from '../../../prisma/prisma.service';

/**
 * Implémentation Prisma du UserRepository
 * Couche Infrastructure - connaît Prisma
 */
@Injectable()
export class UserPrismaRepository implements UserRepositoryContract {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: User): Promise<User> {
    const created = await this.prisma.users.create({
      data: {
        id: user.id,
        email: user.email,
        username: user.username,
        password_hash: user.passwordHash,
        first_name: user.firstName,
        last_name: user.lastName,
        date_of_birth: user.dateOfBirth,
        role: user.role as any,
        email_verified_at: user.emailVerifiedAt,
      },
    });

    return User.fromPersistence(created);
  }

  async findById(id: string): Promise<User | null> {
    const user = await this.prisma.users.findUnique({
      where: { id },
      select: {
        id: true, email: true, username: true,
        first_name: true, last_name: true, date_of_birth: true,
        created_at: true, role: true, password_hash: true,
        is_suspended: true, avatar_url: true, email_verified_at: true,
      },
    });

    return user ? User.fromPersistence(user) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await this.prisma.users.findFirst({
      where: { email },
      select: {
        id: true,
        email: true,
        username: true,
        first_name: true,
        last_name: true,
        date_of_birth: true,
        created_at: true,
        role: true,
        is_suspended: true,
        email_verified_at: true,
      },
    });

    return user ? User.fromPersistence({ ...user, password_hash: null }) : null;
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    const user = await this.prisma.users.findFirst({
      where: { email },
    });

    return user ? User.fromPersistence(user) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const user = await this.prisma.users.findFirst({
      where: { username },
    });

    return user ? User.fromPersistence(user) : null;
  }

  async existsByEmail(email: string): Promise<boolean> {
    const count = await this.prisma.users.count({
      where: { email },
    });
    return count > 0;
  }

  async existsByUsername(username: string): Promise<boolean> {
    const count = await this.prisma.users.count({
      where: { username },
    });
    return count > 0;
  }

  async update(id: string, data: Partial<User> & { avatarUrl?: string | null }): Promise<User> {
    const updated = await this.prisma.users.update({
      where: { id },
      data: {
        ...(data.email && { email: data.email }),
        ...(data.username && { username: data.username }),
        ...(data.firstName && { first_name: data.firstName }),
        ...(data.lastName && { last_name: data.lastName }),
        ...(data.dateOfBirth && { date_of_birth: data.dateOfBirth }),
        ...(data.avatarUrl !== undefined && { avatar_url: data.avatarUrl }),
      },
    });

    return User.fromPersistence(updated);
  }

  async markEmailVerified(id: string): Promise<void> {
    await this.prisma.users.update({ where: { id }, data: { email_verified_at: new Date() } });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.users.delete({
      where: { id },
    });
  }
}