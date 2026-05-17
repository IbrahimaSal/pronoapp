/**
 * US-001 — SUPERADMIN : rôle + bootstrap + gestion compétitions
 *
 * Infrastructure : AppModule complet, vraie DB de test (DATABASE_URL_TEST)
 * Runner : pnpm test (depuis api/)
 */

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// ─── Setup ────────────────────────────────────────────────────────────────────

let app: INestApplication;
let prisma: PrismaService;
let superadminToken: string;
let userToken: string;

beforeAll(async () => {
  const module: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  app = module.createNestApplication();
  app.setGlobalPrefix('api');
  await app.init();

  prisma = app.get(PrismaService);
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  // Truncate dans l'ordre des FK — conserver le SUPERADMIN (créé par bootstrap)
  await prisma.$executeRaw`DELETE FROM public.predictions`;
  await prisma.$executeRaw`DELETE FROM ds.ds_fixture_events`;
  await prisma.$executeRaw`DELETE FROM ds.ds_fixture_scores`;
  await prisma.$executeRaw`DELETE FROM ds.ds_fixtures`;
  await prisma.$executeRaw`DELETE FROM public.league_competitions`;
  await prisma.$executeRaw`DELETE FROM ds.ds_competitions`;
  await prisma.$executeRaw`DELETE FROM public.users WHERE role != 'SUPERADMIN'`;
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function loginSuperAdmin(): Promise<string> {
  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({
      email: process.env.SUPERADMIN_EMAIL,
      password: process.env.SUPERADMIN_PASSWORD,
    });
  return res.body.accessToken;
}

async function createAndLoginUser(): Promise<string> {
  await request(app.getHttpServer())
    .post('/api/auth/register')
    .send({
      email: 'testuser@example.com',
      username: 'testuser',
      password: 'Password1',
      firstName: 'Test',
      lastName: 'User',
      dateOfBirth: '1990-01-01',
    });

  const res = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email: 'testuser@example.com', password: 'Password1' });

  return res.body.accessToken;
}

// ─── Guard & Auth (TDD) ───────────────────────────────────────────────────────

describe('RolesGuard — GET /admin/ping', () => {
  it('retourne 401 sans token', async () => {
    // Arrange : aucun token
    // Act
    const res = await request(app.getHttpServer()).get('/api/admin/ping');
    // Assert
    expect(true).toBe(false); // TODO : implémenter avant de passer au vert
  });

  it('retourne 403 avec un token USER valide', async () => {
    // Arrange
    userToken = await createAndLoginUser();
    // Act
    const res = await request(app.getHttpServer())
      .get('/api/admin/ping')
      .set('Authorization', `Bearer ${userToken}`);
    // Assert
    expect(true).toBe(false); // TODO
  });

  it('retourne 200 avec un token SUPERADMIN valide', async () => {
    // Arrange
    superadminToken = await loginSuperAdmin();
    // Act
    const res = await request(app.getHttpServer())
      .get('/api/admin/ping')
      .set('Authorization', `Bearer ${superadminToken}`);
    // Assert
    expect(true).toBe(false); // TODO
  });
});

// ─── JWT payload (TDD) ────────────────────────────────────────────────────────

describe('JWT — champ role', () => {
  it('le token retourné à la connexion SUPERADMIN contient role = SUPERADMIN', async () => {
    // Arrange + Act
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: process.env.SUPERADMIN_EMAIL,
        password: process.env.SUPERADMIN_PASSWORD,
      });
    // Assert : décoder le JWT (base64) et vérifier le champ role
    const payload = JSON.parse(
      Buffer.from(res.body.accessToken.split('.')[1], 'base64').toString(),
    );
    expect(true).toBe(false); // TODO : expect(payload.role).toBe('SUPERADMIN')
  });

  it('le token retourné à la connexion USER contient role = USER', async () => {
    // Arrange
    userToken = await createAndLoginUser();
    // Act : décoder le JWT
    const payload = JSON.parse(
      Buffer.from(userToken.split('.')[1], 'base64').toString(),
    );
    // Assert
    expect(true).toBe(false); // TODO : expect(payload.role).toBe('USER')
  });
});

// ─── Bootstrap SUPERADMIN — idempotence (TDD) ─────────────────────────────────

describe('Bootstrap SUPERADMIN — idempotence', () => {
  it('un seul compte SUPERADMIN existe en base après le démarrage', async () => {
    // Arrange : le module a démarré (onApplicationBootstrap exécuté dans beforeAll)
    // Act
    const count = await prisma.users.count({ where: { role: 'SUPERADMIN' as any } });
    // Assert
    expect(true).toBe(false); // TODO : expect(count).toBe(1)
  });

  it('relancer le bootstrap ne crée pas de deuxième SUPERADMIN', async () => {
    // Arrange : appeler manuellement le bootstrap service une deuxième fois
    // Act + Assert
    expect(true).toBe(false); // TODO : appeler SuperAdminBootstrapService.bootstrap() deux fois
  });
});

// ─── Email réservé (TDD) ──────────────────────────────────────────────────────

describe('Email SUPERADMIN réservé', () => {
  it('retourne 409 si inscription avec l email SUPERADMIN', async () => {
    // Arrange
    const superadminEmail = process.env.SUPERADMIN_EMAIL;
    // Act
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({
        email: superadminEmail,
        username: 'hacker',
        password: 'Password1',
        firstName: 'Bad',
        lastName: 'Actor',
        dateOfBirth: '1990-01-01',
      });
    // Assert
    expect(true).toBe(false); // TODO : expect(res.status).toBe(409)
  });
});

// ─── Cascade DELETE compétition (TDD) ─────────────────────────────────────────

describe('DELETE /admin/competitions/:id — cascade', () => {
  it('supprime les predictions, fixtures et la compétition dans le bon ordre', async () => {
    // Arrange : créer en base une compétition + fixture + prediction liées
    superadminToken = await loginSuperAdmin();
    // TODO : insérer les données de test directement en DB via prisma

    // Act
    // const res = await request(app.getHttpServer())
    //   .delete(`/api/admin/competitions/${competitionId}`)
    //   .set('Authorization', `Bearer ${superadminToken}`);

    // Assert : vérifier que chaque table est vide
    expect(true).toBe(false); // TODO
  });

  it('retourne 404 si la compétition n existe pas', async () => {
    // Arrange
    superadminToken = await loginSuperAdmin();
    // Act
    const res = await request(app.getHttpServer())
      .delete('/api/admin/competitions/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${superadminToken}`);
    // Assert
    expect(true).toBe(false); // TODO : expect(res.status).toBe(404)
  });

  it('retourne 403 si appelé par un USER', async () => {
    // Arrange
    userToken = await createAndLoginUser();
    // Act
    const res = await request(app.getHttpServer())
      .delete('/api/admin/competitions/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${userToken}`);
    // Assert
    expect(true).toBe(false); // TODO : expect(res.status).toBe(403)
  });
});

// ─── CRUD Compétitions (post-implémentation) ──────────────────────────────────

describe('GET /admin/competitions', () => {
  it('retourne la liste des compétitions en base avec les champs attendus', async () => {
    // TODO après implémentation
  });

  it('retourne un tableau vide si aucune compétition en base', async () => {
    // TODO après implémentation
  });
});

describe('POST /admin/competitions', () => {
  it('crée la compétition avec is_live_tracked = true par défaut', async () => {
    // TODO après implémentation
  });

  it('retourne 409 si la compétition existe déjà (même external_id + sport)', async () => {
    // TODO après implémentation
  });

  it('retourne 403 si appelé par un USER', async () => {
    // TODO après implémentation
  });
});

describe('PATCH /admin/competitions/:id', () => {
  it('met à jour is_live_tracked sans affecter les autres champs', async () => {
    // TODO après implémentation
  });
});
