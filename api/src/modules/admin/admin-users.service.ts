import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Role } from '../../common/enums/role.enum';

@Injectable()
export class AdminUsersService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers(q?: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = q
      ? {
          OR: [
            { email: { contains: q, mode: 'insensitive' as const } },
            { username: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      this.prisma.users.findMany({
        where,
        select: {
          id: true,
          email: true,
          username: true,
          first_name: true,
          last_name: true,
          avatar_url: true,
          role: true,
          is_suspended: true,
          created_at: true,
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.users.count({ where }),
    ]);

    return {
      data: users.map((u) => this.format(u)),
      total,
      page,
      limit,
    };
  }

  async getUser(id: string) {
    const user = await this.prisma.users.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        username: true,
        first_name: true,
        last_name: true,
        avatar_url: true,
        role: true,
        is_suspended: true,
        xp: true,
        level: true,
        created_at: true,
      },
    });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    return this.format(user);
  }

  async patchUser(id: string, dto: { username?: string; email?: string; avatarUrl?: string; isSuspended?: boolean }) {
    const user = await this.prisma.users.findUnique({ where: { id }, select: { id: true } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');

    await this.prisma.users.update({
      where: { id },
      data: {
        ...(dto.username !== undefined && { username: dto.username.trim() }),
        ...(dto.email !== undefined && { email: dto.email.trim().toLowerCase() }),
        ...(dto.avatarUrl !== undefined && { avatar_url: dto.avatarUrl }),
        ...(dto.isSuspended !== undefined && { is_suspended: dto.isSuspended }),
      },
    });
  }

  async patchRole(id: string, role: string) {
    if (role !== Role.USER && role !== Role.ADMIN) {
      throw new BadRequestException('Rôle invalide : USER ou ADMIN uniquement');
    }

    const user = await this.prisma.users.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    if (user.role === Role.SUPERADMIN) {
      throw new ForbiddenException('Impossible de modifier le rôle du SUPERADMIN');
    }

    await this.prisma.users.update({ where: { id }, data: { role: role as any } });
  }

  private format(u: any) {
    return {
      id: u.id,
      email: u.email,
      username: u.username,
      firstName: u.first_name,
      lastName: u.last_name,
      avatarUrl: u.avatar_url ?? null,
      role: u.role,
      isSuspended: u.is_suspended,
      xp: u.xp,
      level: u.level,
      createdAt: u.created_at,
    };
  }
}
