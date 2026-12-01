import { Role } from '../../../../common/enums/role.enum';

export class User {
    constructor(
      public readonly id: string,
      public readonly email: string,
      public readonly username: string,
      public readonly firstName: string | null,
      public readonly lastName: string | null,
      public readonly dateOfBirth: Date | null,
      public readonly createdAt: Date,
      public readonly role: Role = Role.USER,
      public readonly passwordHash?: string | null,
      public readonly isSuspended: boolean = false,
      public readonly avatarUrl?: string | null,
      public readonly emailVerifiedAt: Date | null = null,
    ) {}

    static create(data: {
      id: string;
      email: string;
      username: string;
      firstName?: string | null;
      lastName?: string | null;
      dateOfBirth?: Date | null;
      role?: Role;
      passwordHash?: string;
      emailVerifiedAt?: Date | null;
    }): User {
      return new User(
        data.id,
        data.email,
        data.username,
        data.firstName ?? null,
        data.lastName ?? null,
        data.dateOfBirth ?? null,
        new Date(),
        data.role ?? Role.USER,
        data.passwordHash,
        false,
        null,
        data.emailVerifiedAt ?? null,
      );
    }

    static fromPersistence(data: {
      id: string;
      email: string;
      username: string;
      first_name: string | null;
      last_name: string | null;
      date_of_birth: Date | null;
      created_at: Date;
      role?: string | null;
      password_hash?: string | null;
      is_suspended?: boolean | null;
      avatar_url?: string | null;
      email_verified_at?: Date | null;
    }): User {
      return new User(
        data.id,
        data.email,
        data.username,
        data.first_name,
        data.last_name,
        data.date_of_birth,
        data.created_at,
        (data.role as Role) ?? Role.USER,
        data.password_hash,
        data.is_suspended ?? false,
        data.avatar_url ?? null,
        data.email_verified_at ?? null,
      );
    }

    isEmailVerified(): boolean {
      return !!this.emailVerifiedAt;
    }

    hasPassword(): boolean {
      return !!this.passwordHash;
    }

    getFullName(): string {
      return [this.firstName, this.lastName].filter(Boolean).join(' ');
    }

    toJSON() {
      return {
        id: this.id,
        email: this.email,
        username: this.username,
        firstName: this.firstName,
        lastName: this.lastName,
        dateOfBirth: this.dateOfBirth,
        createdAt: this.createdAt,
        role: this.role,
        avatarUrl: this.avatarUrl ?? null,
      };
    }
  }