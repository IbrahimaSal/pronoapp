import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { Role } from '../../../../common/enums/role.enum';
import { User } from '../../../users/domain/entities/user.entity';
import { USER_REPOSITORY, UserRepositoryContract } from '../../../users/domain/contracts/user.repository.contract';

@Injectable()
export class SuperAdminBootstrapService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SuperAdminBootstrapService.name);

  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryContract,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const email = this.configService.get<string>('SUPERADMIN_EMAIL');
    const password = this.configService.get<string>('SUPERADMIN_PASSWORD');

    if (!email || !password) {
      this.logger.warn('SUPERADMIN_EMAIL or SUPERADMIN_PASSWORD not set — skipping bootstrap');
      return;
    }

    const existing = await this.userRepository.findByEmail(email);
    if (existing) {
      this.logger.log('SuperAdmin account already exists');
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const superadmin = User.create({
      id: randomUUID(),
      email,
      username: 'superadmin',
      firstName: 'Super',
      lastName: 'Admin',
      dateOfBirth: new Date('1990-01-01'),
      role: Role.SUPERADMIN,
      passwordHash,
      emailVerifiedAt: new Date(),
    });

    await this.userRepository.create(superadmin);
    this.logger.log(`SuperAdmin account created (${email})`);
  }
}
