/**
 * US-119 — Le port du data-service s'ouvre sans attendre la synchronisation de démarrage (DETTE-001).
 * Application Nest réelle (listen sur port éphémère, sonde TCP du healthcheck), services de synchronisation doublés.
 */
import { connect } from 'net';
import { AddressInfo } from 'net';
import { INestApplication, Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SchedulerService } from './scheduler.service';
import { JobProducer } from './producers/job.producer';
import { CatchUpService } from './catch-up.service';
import { BootstrapCalendarSyncService } from './bootstrap-calendar-sync.service';
import { SeasonRolloverService } from './season-rollover.service';

type Step = 'catch-up' | 'calendar' | 'enqueue';

function deferred() {
  let resolve!: () => void;
  let reject!: (err: Error) => void;
  const promise = new Promise<void>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function probe(port: number): Promise<'connect' | 'error'> {
  return new Promise((resolve) => {
    const socket = connect(port, '127.0.0.1');
    socket.on('connect', () => { socket.destroy(); resolve('connect'); });
    socket.on('error', () => resolve('error'));
  });
}

/** Résout quand la fonction doublée a été appelée. */
function calledOnce(mock: jest.Mock): Promise<void> {
  return new Promise((resolve) => {
    const original = mock.getMockImplementation();
    mock.mockImplementation((...args: unknown[]) => {
      resolve();
      return original?.(...args);
    });
  });
}

let app: INestApplication;
let calls: string[];
let catchUp: jest.Mock;
let calendar: jest.Mock;
let enqueue: jest.Mock;

async function start(): Promise<number> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      SchedulerService,
      { provide: CatchUpService, useValue: { run: catchUp } },
      { provide: BootstrapCalendarSyncService, useValue: { run: calendar } },
      { provide: JobProducer, useValue: { enqueueSyncDaily: enqueue } },
      { provide: SeasonRolloverService, useValue: { run: jest.fn() } },
    ],
  }).compile();
  app = moduleRef.createNestApplication({ logger: false });
  await app.listen(0, '127.0.0.1');
  return (app.getHttpServer().address() as AddressInfo).port;
}

function step(name: Step, impl: () => Promise<void> = () => Promise.resolve()) {
  return jest.fn(async () => {
    calls.push(`start:${name}`);
    await impl();
    calls.push(`end:${name}`);
  });
}

let errorLog: jest.SpyInstance;
let infoLog: jest.SpyInstance;

beforeEach(() => {
  calls = [];
  errorLog = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  infoLog = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  catchUp = step('catch-up');
  calendar = step('calendar');
  enqueue = step('enqueue');
});

afterEach(async () => {
  await app?.close();
  jest.restoreAllMocks();
});

const errorLines = () => errorLog.mock.calls.map((c) => String(c[0]));

describe('ouverture du port', () => {
  it('TA-1 : le port répond pendant que le rattrapage est bloqué', async () => {
    const gate = deferred();
    catchUp = step('catch-up', () => gate.promise);
    const enqueued = calledOnce(enqueue);
    const port = await start();

    expect(await probe(port)).toBe('connect');
    expect(calendar).not.toHaveBeenCalled();
    expect(enqueue).not.toHaveBeenCalled();

    gate.resolve();
    await enqueued;
    expect(enqueue).toHaveBeenCalledWith('full');
  });

  it('TA-3 : le port répond pendant que le calendrier est bloqué', async () => {
    const gate = deferred();
    calendar = step('calendar', () => gate.promise);
    const calendarStarted = calledOnce(calendar);
    const enqueued = calledOnce(enqueue);
    const port = await start();
    await calendarStarted;

    expect(await probe(port)).toBe('connect');
    expect(enqueue).not.toHaveBeenCalled();

    gate.resolve();
    await enqueued;
  });
});

describe('ordre et isolation des étapes', () => {
  it('TA-5 : rattrapage, calendrier puis mise en file, jamais en même temps', async () => {
    const enqueued = calledOnce(enqueue);
    await start();
    await enqueued;
    await new Promise((r) => setImmediate(r));
    expect(calls).toEqual(['start:catch-up', 'end:catch-up', 'start:calendar', 'end:calendar', 'start:enqueue', 'end:enqueue']);
    const done = infoLog.mock.calls.map((c) => String(c[0])).filter((l) => / done in \d+ ms$/.test(l));
    expect(done.map((l) => l.replace(/ done in \d+ ms$/, ''))).toEqual([
      'Bootstrap: catch-up sync', 'Bootstrap: per-competition calendar sync', 'Bootstrap: full sync-daily enqueue',
    ]);
  });

  it('TA-6 : une erreur du rattrapage est journalisée et la suite s\'exécute', async () => {
    catchUp = step('catch-up', () => Promise.reject(new Error('provider 500')));
    const enqueued = calledOnce(enqueue);
    const port = await start();
    await enqueued;

    expect(errorLines()).toContain('Bootstrap: catch-up sync failed: provider 500');
    expect(calls.filter((c) => c.startsWith('start:'))).toEqual(['start:catch-up', 'start:calendar', 'start:enqueue']);
    expect(await probe(port)).toBe('connect');
  });

  it('TA-7 : une erreur du calendrier est journalisée et la mise en file a lieu', async () => {
    calendar = step('calendar', () => Promise.reject(new Error('429')));
    const enqueued = calledOnce(enqueue);
    await start();
    await enqueued;

    expect(errorLines()).toContain('Bootstrap: per-competition calendar sync failed: 429');
    expect(enqueue).toHaveBeenCalledWith('full');
  });

  it('TA-8 : une erreur de mise en file est journalisée, le service reste joignable', async () => {
    const failed = deferred();
    enqueue = jest.fn(async () => { failed.resolve(); throw new Error('redis down'); });
    const port = await start();
    await failed.promise;
    await new Promise((r) => setImmediate(r));

    expect(errorLines()).toContain('Bootstrap: full sync-daily enqueue failed: redis down');
    expect(await probe(port)).toBe('connect');
  });

  // Un rejet non géré ferait échouer le test via jest-circus ; le `process` du test est une copie (écouteur inopérant).
  it('TA-9 : un rejet tardif, après l\'ouverture du port, est journalisé et la suite s\'exécute', async () => {
    const gate = deferred();
    catchUp = step('catch-up', () => gate.promise);
    const enqueued = calledOnce(enqueue);
    const port = await start();
    expect(await probe(port)).toBe('connect');

    gate.reject(new Error('late failure'));
    await enqueued;
    await new Promise((r) => setImmediate(r));

    expect(errorLines()).toContain('Bootstrap: catch-up sync failed: late failure');
    expect(calendar).toHaveBeenCalled();
  });
});

describe('arrêt', () => {
  it('TA-11 : un arrêt pendant le rattrapage empêche les étapes suivantes', async () => {
    const gate = deferred();
    catchUp = step('catch-up', () => gate.promise);
    await start();
    await app.close();

    gate.resolve();
    await new Promise((r) => setImmediate(r));
    expect(calendar).not.toHaveBeenCalled();
    expect(enqueue).not.toHaveBeenCalled();
  });
});
