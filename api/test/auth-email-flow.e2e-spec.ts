/**
 * US-080 — Parcours email sur écran unique : check/email + inscription minimale.
 * US-081 — Vérification de l'email par code (envoi d'email remplacé par un faux qui capture le code).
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
import { MAIL_SENDER, MailMessage } from '../src/modules/auth/domain/contracts/mail-sender.contract';

const STRONG_PASSWORD = 'Prono2026x';

let container: StartedPostgreSqlContainer;
let app: INestApplication;
let prisma: PrismaService;
const sentMails: MailMessage[] = [];
const lastCode = () => /(\d{6})$/.exec(sentMails[sentMails.length - 1].subject)![1];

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
  })
    .overrideProvider(MAIL_SENDER)
    .useValue({ send: async (m: MailMessage) => { sentMails.push(m); } })
    .compile();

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
  sentMails.length = 0;
});

const http = () => request(app.getHttpServer());
const register = (body: Record<string, unknown>) => http().post('/api/auth/register').send(body);
const login = (email: string, password = STRONG_PASSWORD) => http().post('/api/auth/login').send({ email, password });
const verify = (email: string, code: string) => http().post('/api/auth/verify-email').send({ email, code });
const resend = (email: string) => http().post('/api/auth/resend-code').send({ email });
const userRow = (email: string) => prisma.users.findUniqueOrThrow({ where: { email } });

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
    const user = await userRow('jean.dupont@orange.fr');
    expect(user.username).toMatch(/^jeandupont_[a-z0-9]+$/);
    expect([user.first_name, user.last_name, user.date_of_birth]).toEqual([null, null, null]);
  });

  it('still stores the optional profile fields when they are provided', async () => {
    const res = await register({
      email: 'marie@orange.fr', password: STRONG_PASSWORD,
      username: 'marie_p', firstName: 'Marie', lastName: 'Durand', dateOfBirth: '1995-04-02',
    });
    expect(res.status).toBe(201);
    expect(await userRow('marie@orange.fr')).toMatchObject({ username: 'marie_p', first_name: 'Marie', last_name: 'Durand' });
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

  it('lets the new account log in with its password once its email is verified', async () => {
    await register({ email: 'login@orange.fr', password: STRONG_PASSWORD }).expect(201);
    await verify('login@orange.fr', lastCode()).expect(200);
    const res = await login('login@orange.fr');
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
  });
});

describe('US-081 — email verification', () => {
  const EMAIL = 'verif@orange.fr';

  it('registers an unverified account: no tokens, a 6-digit code mailed, the code never in the response', async () => {
    const res = await register({ email: EMAIL, password: STRONG_PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ verificationRequired: true, email: EMAIL });
    expect(sentMails).toHaveLength(1);
    expect(sentMails[0]).toMatchObject({ to: EMAIL });
    expect(JSON.stringify(res.body)).not.toContain(lastCode());
    expect((await userRow(EMAIL)).email_verified_at).toBeNull();
    const stored = await prisma.email_verification_codes.findFirstOrThrow();
    expect(stored.code_hash).not.toContain(lastCode());
  });

  it('logs in with tokens once the right code is submitted', async () => {
    await register({ email: EMAIL, password: STRONG_PASSWORD });
    const res = await verify(EMAIL, lastCode());
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect((await userRow(EMAIL)).email_verified_at).not.toBeNull();
  });

  it('rejects a wrong code', async () => {
    await register({ email: EMAIL, password: STRONG_PASSWORD });
    const wrong = lastCode() === '000000' ? '111111' : '000000';
    const res = await verify(EMAIL, wrong);
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Code incorrect');
  });

  it('invalidates the code after 5 wrong attempts, even if the right one is then submitted', async () => {
    await register({ email: EMAIL, password: STRONG_PASSWORD });
    const right = lastCode();
    const wrong = right === '000000' ? '111111' : '000000';
    for (let i = 0; i < 4; i++) await verify(EMAIL, wrong).expect(400);
    expect((await verify(EMAIL, wrong)).body.message).toBe("Trop d'essais, demandez un nouveau code");
    expect((await verify(EMAIL, right)).body.message).toBe("Trop d'essais, demandez un nouveau code");
  });

  it('rejects an expired code', async () => {
    await register({ email: EMAIL, password: STRONG_PASSWORD });
    await prisma.email_verification_codes.updateMany({ data: { expires_at: new Date(Date.now() - 1000) } });
    const res = await verify(EMAIL, lastCode());
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Code expiré, demandez un nouveau code');
  });

  it('refuses a resend during the cooldown, then sends a new code that replaces the old one', async () => {
    await register({ email: EMAIL, password: STRONG_PASSWORD });
    const first = lastCode();
    const tooSoon = await resend(EMAIL);
    expect(tooSoon.status).toBe(429);
    expect(tooSoon.body.message).toMatch(/^Renvoyer dans \d+ s$/);

    await prisma.email_verification_codes.updateMany({ data: { sent_at: new Date(Date.now() - 61_000) } });
    await resend(EMAIL).expect(202);
    const second = lastCode();
    expect(sentMails).toHaveLength(2);
    if (second !== first) expect((await verify(EMAIL, first)).status).toBe(400);
    await verify(EMAIL, second).expect(200);
  });

  it('answers a resend for an unknown email exactly like a known one, without sending anything', async () => {
    const res = await resend('nobody@orange.fr');
    expect(res.status).toBe(202);
    expect(res.body).toEqual({ message: 'Nouveau code envoyé' });
    expect(sentMails).toHaveLength(0);
  });

  it('refuses tokens to an unverified account at login (403 EMAIL_NOT_VERIFIED) and does not spam codes', async () => {
    await register({ email: EMAIL, password: STRONG_PASSWORD });
    const res = await login(EMAIL);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe('EMAIL_NOT_VERIFIED');
    expect(res.body.accessToken).toBeUndefined();
    expect(sentMails).toHaveLength(1);
  });

  it('keeps the usual error for a wrong password on an unverified account', async () => {
    await register({ email: EMAIL, password: STRONG_PASSWORD });
    const res = await login(EMAIL, 'Wrong2026x');
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Email ou mot de passe incorrect');
  });

  it('lets an already verified account log in without any code', async () => {
    await register({ email: EMAIL, password: STRONG_PASSWORD });
    await prisma.users.updateMany({ data: { email_verified_at: new Date() } });
    sentMails.length = 0;
    await login(EMAIL).expect(200);
    expect(sentMails).toHaveLength(0);
  });
});
