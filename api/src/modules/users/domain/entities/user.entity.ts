/**
 * Entité User du domaine
 * Représentation pure du métier, sans dépendance technique
 */
export class User {
    constructor(
      public readonly id: string,
      public readonly email: string,
      public readonly username: string,
      public readonly firstName: string,
      public readonly lastName: string,
      public readonly dateOfBirth: Date,
      public readonly createdAt: Date,
      public readonly passwordHash?: string | null,
    ) {}
  
    /**
     * Factory method pour créer un nouvel utilisateur
     */
    static create(data: {
      id: string;
      email: string;
      username: string;
      firstName: string;
      lastName: string;
      dateOfBirth: Date;
      passwordHash?: string;
    }): User {
      return new User(
        data.id,
        data.email,
        data.username,
        data.firstName,
        data.lastName,
        data.dateOfBirth,
        new Date(),
        data.passwordHash,
      );
    }
  
    /**
     * Reconstituer depuis la DB
     */
    static fromPersistence(data: {
      id: string;
      email: string;
      username: string;
      first_name: string;
      last_name: string;
      date_of_birth: Date;
      created_at: Date;
      password_hash?: string | null;
    }): User {
      return new User(
        data.id,
        data.email,
        data.username,
        data.first_name,
        data.last_name,
        data.date_of_birth,
        data.created_at,
        data.password_hash,
      );
    }
  
    /**
     * Vérifier si l'utilisateur a un mot de passe (non OAuth)
     */
    hasPassword(): boolean {
      return !!this.passwordHash;
    }
  
    /**
     * Obtenir le nom complet
     */
    getFullName(): string {
      return `${this.firstName} ${this.lastName}`;
    }
  
    /**
     * Convertir en JSON (sans password)
     */
    toJSON() {
      return {
        id: this.id,
        email: this.email,
        username: this.username,
        firstName: this.firstName,
        lastName: this.lastName,
        dateOfBirth: this.dateOfBirth,
        createdAt: this.createdAt,
      };
    }
  }