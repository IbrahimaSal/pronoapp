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

import {
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  UpdateUserDto,
} from "./data-contracts";
import { ContentType, HttpClient, RequestParams } from "./http-client";

export class Api<SecurityDataType = unknown> {
  http: HttpClient<SecurityDataType>;

  constructor(http: HttpClient<SecurityDataType>) {
    this.http = http;
  }

  /**
   * No description
   *
   * @tags Authentication
   * @name AuthControllerRegister
   * @summary Inscrire un nouvel utilisateur
   * @request POST:/api/auth/register
   */
  authControllerRegister = (data: RegisterDto, params: RequestParams = {}) =>
    this.http.request<any, void>({
      path: `/api/auth/register`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      format: "json",
      ...params,
    });
  /**
   * No description
   *
   * @tags Authentication
   * @name AuthControllerLogin
   * @summary Se connecter
   * @request POST:/api/auth/login
   */
  authControllerLogin = (data: LoginDto, params: RequestParams = {}) =>
    this.http.request<any, void>({
      path: `/api/auth/login`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      format: "json",
      ...params,
    });
  /**
   * No description
   *
   * @tags Authentication
   * @name AuthControllerRefresh
   * @summary Rafraîchir l'access token
   * @request POST:/api/auth/refresh
   */
  authControllerRefresh = (data: RefreshTokenDto, params: RequestParams = {}) =>
    this.http.request<void, void>({
      path: `/api/auth/refresh`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });
  /**
   * No description
   *
   * @tags Authentication
   * @name AuthControllerLogout
   * @summary Se déconnecter
   * @request POST:/api/auth/logout
   * @secure
   */
  authControllerLogout = (data: RefreshTokenDto, params: RequestParams = {}) =>
    this.http.request<void, any>({
      path: `/api/auth/logout`,
      method: "POST",
      body: data,
      secure: true,
      type: ContentType.Json,
      ...params,
    });
  /**
   * No description
   *
   * @tags Authentication
   * @name AuthControllerLogoutAll
   * @summary Se déconnecter de tous les appareils
   * @request POST:/api/auth/logout-all
   * @secure
   */
  authControllerLogoutAll = (params: RequestParams = {}) =>
    this.http.request<void, any>({
      path: `/api/auth/logout-all`,
      method: "POST",
      secure: true,
      ...params,
    });
  /**
   * No description
   *
   * @tags Authentication
   * @name AuthControllerGetCurrentUser
   * @summary Obtenir l'utilisateur connecté
   * @request GET:/api/auth/me
   * @secure
   */
  authControllerGetCurrentUser = (params: RequestParams = {}) =>
    this.http.request<any, any>({
      path: `/api/auth/me`,
      method: "GET",
      secure: true,
      format: "json",
      ...params,
    });
  /**
   * No description
   *
   * @tags Users
   * @name UsersControllerFindById
   * @summary Trouver un utilisateur par ID
   * @request GET:/api/users/{id}
   * @secure
   */
  usersControllerFindById = (id: string, params: RequestParams = {}) =>
    this.http.request<any, void>({
      path: `/api/users/${id}`,
      method: "GET",
      secure: true,
      format: "json",
      ...params,
    });
  /**
   * No description
   *
   * @tags Users
   * @name UsersControllerUpdate
   * @summary Mettre à jour un utilisateur
   * @request PATCH:/api/users/{id}
   * @secure
   */
  usersControllerUpdate = (
    id: string,
    data: UpdateUserDto,
    params: RequestParams = {},
  ) =>
    this.http.request<void, void>({
      path: `/api/users/${id}`,
      method: "PATCH",
      body: data,
      secure: true,
      type: ContentType.Json,
      ...params,
    });
  /**
   * No description
   *
   * @tags Users
   * @name UsersControllerRemove
   * @summary Supprimer un utilisateur
   * @request DELETE:/api/users/{id}
   * @secure
   */
  usersControllerRemove = (id: string, params: RequestParams = {}) =>
    this.http.request<void, void>({
      path: `/api/users/${id}`,
      method: "DELETE",
      secure: true,
      ...params,
    });
  /**
   * No description
   *
   * @tags Users
   * @name UsersControllerFindByEmail
   * @summary Trouver un utilisateur par email
   * @request GET:/api/users/email/{email}
   * @secure
   */
  usersControllerFindByEmail = (email: string, params: RequestParams = {}) =>
    this.http.request<void, void>({
      path: `/api/users/email/${email}`,
      method: "GET",
      secure: true,
      ...params,
    });
  /**
   * No description
   *
   * @tags Users
   * @name UsersControllerFindByUsername
   * @summary Trouver un utilisateur par username
   * @request GET:/api/users/username/{username}
   * @secure
   */
  usersControllerFindByUsername = (
    username: string,
    params: RequestParams = {},
  ) =>
    this.http.request<void, void>({
      path: `/api/users/username/${username}`,
      method: "GET",
      secure: true,
      ...params,
    });
  /**
   * No description
   *
   * @tags Users
   * @name UsersControllerCheckEmail
   * @summary Vérifier si un email existe
   * @request GET:/api/users/check/email
   * @secure
   */
  usersControllerCheckEmail = (
    query: {
      /** Email à vérifier */
      email: string;
    },
    params: RequestParams = {},
  ) =>
    this.http.request<any, any>({
      path: `/api/users/check/email`,
      method: "GET",
      query: query,
      secure: true,
      format: "json",
      ...params,
    });
  /**
   * No description
   *
   * @tags Users
   * @name UsersControllerCheckUsername
   * @summary Vérifier si un username existe
   * @request GET:/api/users/check/username
   * @secure
   */
  usersControllerCheckUsername = (
    query: {
      /** Username à vérifier */
      username: string;
    },
    params: RequestParams = {},
  ) =>
    this.http.request<any, any>({
      path: `/api/users/check/username`,
      method: "GET",
      query: query,
      secure: true,
      format: "json",
      ...params,
    });
}
