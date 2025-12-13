/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface RegisterDto {
  /**
   * Email de l'utilisateur
   * @example "john.doe@example.com"
   */
  email: string;
  /**
   * Nom d'utilisateur unique (3-50 caractères, lettres, chiffres et underscore)
   * @example "johndoe"
   */
  username: string;
  /**
   * Mot de passe (min 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre)
   * @example "Password123!"
   */
  password: string;
  /**
   * Prénom
   * @example "John"
   */
  firstName: string;
  /**
   * Nom de famille
   * @example "Doe"
   */
  lastName: string;
  /**
   * Date de naissance (format YYYY-MM-DD)
   * @example "1990-01-15"
   */
  dateOfBirth: string;
}

export interface LoginDto {
  /**
   * Email de l'utilisateur
   * @example "john.doe@example.com"
   */
  email: string;
  /**
   * Mot de passe
   * @example "Password123!"
   */
  password: string;
}

export interface RefreshTokenDto {
  /**
   * Refresh token obtenu lors du login
   * @example "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
   */
  refreshToken: string;
}

export interface UpdateUserDto {
  /** @example "John" */
  firstName?: string;
  /** @example "Doe" */
  lastName?: string;
  /** @example "1990-01-15" */
  dateOfBirth?: string;
}
