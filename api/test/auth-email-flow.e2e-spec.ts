/**
 * US-080 — Parcours email sur écran unique : check/email + inscription minimale.
 *
 * Infrastructure : PostgreSQL éphémère (TestContainers, Docker requis), schéma appliqué par `prisma db push`.
 * Module : Auth + Users + Providers (pas d'AppModule : évite Redis/BullMQ, hors sujet ici).
 * Runner : pnpm exec jest -c api/jest.e2e.config.ts
 */
import { execSync } from 'child_process';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import request = require('supertest');
import { PrismaModule } from '../src/prisma/prisma.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuthModule } from '../src/modules/auth/auth.module';
import { UsersModule } from '../src/modules/users/users.module';
import { ProvidersModule } from '../src/modules/providers/providers.module';
import { JwtAuthGuard } from '../src/modules/auth/guards/jwt-auth-guard';

const STRONG_PASSWORD = 'Prono2026x';

let container: StartedPostgreSqlContainer;
let app: INestApplication;
let prisma: PrismaService;

beforeAll(async () => {
  container = await new PostgreSqlContainer('postgres:16-alpine').start();
  process.env.DATABASE_URL = container.getConnectionUri();
  process.env.JWT_SECRET ??= 'e2e-secret';
  process.env.JWT_REFRESH_SECRET ??= 'e2e-refresh-secret';
  execSync('pnpm exec prisma db push --schema=api/prisma/schema.prisma --skip-generate --accept-data-loss', {
    env: process.env,
    stdio: 'ignore',
  });

  const module = await Test.createTestingModule({
    imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), PrismaModule, AuthModule, UsersModule, ProvidersModule],
    providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
  }).compile();

  app = module.createNestApplication();
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.init();
  prisma = app.get(PrismaService);
}, 120_000);

afterAll(async () => {
  await app?.close();
  await container?.stop();
});

beforeEach(async () => {
  await prisma.$executeRawUnsafe('TRUNCATE public.users CASCADE');
});

const http = () => request(app.getHttpServer());
const register = (body: Record<string, unknown>) => http().post('/api/auth/register').send(body);

describe('GET /api/users/check/email', () => {
  it('reports an unknown email as not existing and without password', async () => {
    const res = await http().get('/api/users/check/email').query({ email: 'nobody@orange.fr' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ exists: false, hasPassword: false });
  });

  it('reports an email account as existing with a password', async () => {
    await register({ email: 'jean@orange.fr', password: STRONG_PASSWORD }).expect(201);
    const res = await http().get('/api/users/check/email').query({ email: 'jean@orange.fr' });
    expect(res.body).toEqual({ exists: true, hasPassword: true });
  });

  it('reports a Google-only account as existing without a password', async () => {
    await register({ email: 'g@gmail.com', password: STRONG_PASSWORD }).expect(201);
    await prisma.$executeRawUnsafe(`UPDATE public.users SET password_hash = NULL WHERE email = 'g@gmail.com'`);
    const res = await http().get('/api/users/check/email').query({ email: 'g@gmail.com' });
    expect(res.body).toEqual({ exists: true, hasPassword: false });
  });
});

describe('POST /api/auth/register', () => {
  it('creates an account from email and password only, with a generated username and empty profile fields', async () => {
    const res = await register({ email: 'jean.dupont@orange.fr', password: STRONG_PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user.username).toMatch(/^jeandupont_[a-z0-9]+$/);
    expect(res.body.user.firstName ?? null).toBeNull();
    expect(res.body.user.lastName ?? null).toBeNull();
    expect(res.body.user.dateOfBirth ?? null).toBeNull();
  });

  it('still stores the optional profile fields when they are provided', async () => {
    const res = await register({
      email: 'marie@orange.fr', password: STRONG_PASSWORD,
      username: 'marie_p', firstName: 'Marie', lastName: 'Durand', dateOfBirth: '1995-04-02',
    });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ username: 'marie_p', firstName: 'Marie', lastName: 'Durand' });
  });

  it('rejects a password that breaks the password rule with a readable message', async () => {
    const res = await register({ email: 'weak@orange.fr', password: 'abc' });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body.message)).toContain('8 caractères');
  });

  it('rejects an email that is already used', async () => {
    await register({ email: 'twice@orange.fr', password: STRONG_PASSWORD }).expect(201);
    await register({ email: 'twice@orange.fr', password: STRONG_PASSWORD }).expect(409);
  });

  it('lets the new account log in with its password', async () => {
    await register({ email: 'login@orange.fr', password: STRONG_PASSWORD }).expect(201);
    const res = await http().post('/api/auth/login').send({ email: 'login@orange.fr', password: STRONG_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
  });
});
