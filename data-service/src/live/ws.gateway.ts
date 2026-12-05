import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Inject, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { Redis } from 'ioredis';
import { REDIS_CLIENT } from '../shared/redis/redis.provider';
import { clientIp } from './client-ip';
import { LiveSubscriptionService } from './live-subscription.service';

const MAX_FIXTURES_PER_CONNECTION = 5;
const MAX_CONNECTIONS_PER_IP = 3;
const CONNECTION_TIMEOUT_MS = 60_000;

// Track connections per IP
const ipConnections = new Map<string, Set<string>>();

@WebSocketGateway({
  namespace: '/live',
  cors: { origin: '*' },
  transports: ['websocket'],
})
export class WsGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(WsGateway.name);
  private readonly clientFixtures = new Map<string, Set<string>>();
  private readonly clientCallbacks = new Map<string, Map<string, (msg: string) => void>>();
  private readonly clientTimers = new Map<string, NodeJS.Timeout>();

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly liveSubscription: LiveSubscriptionService,
  ) {}

  afterInit() {
    this.logger.log('WS Gateway initialized on namespace /live');
  }

  handleConnection(client: Socket) {
    const ip = clientIp(client.handshake);
    const connections = ipConnections.get(ip) ?? new Set<string>();

    if (connections.size >= MAX_CONNECTIONS_PER_IP) {
      client.emit('error', { message: 'Too many connections from your IP' });
      client.disconnect(true);
      return;
    }

    connections.add(client.id);
    ipConnections.set(ip, connections);
    this.clientFixtures.set(client.id, new Set());
    this.clientCallbacks.set(client.id, new Map());

    // Timeout after 60s of inactivity
    const timer = setTimeout(() => {
      this.logger.debug(`Client ${client.id} timed out`);
      client.disconnect(true);
    }, CONNECTION_TIMEOUT_MS);
    this.clientTimers.set(client.id, timer);

    this.logger.debug(`Client connected: ${client.id} from ${ip}`);
  }

  async handleDisconnect(client: Socket) {
    const ip = clientIp(client.handshake);
    const connections = ipConnections.get(ip);
    if (connections) {
      connections.delete(client.id);
      if (connections.size === 0) ipConnections.delete(ip);
    }

    // Cleanup subscriptions
    const fixtures = this.clientFixtures.get(client.id) ?? new Set<string>();
    const callbacks = this.clientCallbacks.get(client.id) ?? new Map<string, (msg: string) => void>();

    for (const fixtureId of fixtures) {
      const cb = callbacks.get(fixtureId);
      if (cb) await this.liveSubscription.unsubscribe(fixtureId, cb).catch(() => null);
    }

    const timer = this.clientTimers.get(client.id);
    if (timer) clearTimeout(timer);

    this.clientFixtures.delete(client.id);
    this.clientCallbacks.delete(client.id);
    this.clientTimers.delete(client.id);

    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribe')
  async handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { fixtureId: string },
  ) {
    const { fixtureId } = data;
    if (!fixtureId) return;

    const fixtures = this.clientFixtures.get(client.id) ?? new Set<string>();
    if (fixtures.size >= MAX_FIXTURES_PER_CONNECTION) {
      client.emit('error', { message: `Max ${MAX_FIXTURES_PER_CONNECTION} fixtures per connection` });
      return;
    }

    if (fixtures.has(fixtureId)) return;

    // Send snapshot
    const hash = await this.redis.hgetall(`fixture:${fixtureId}:live`);
    if (hash && Object.keys(hash).length > 0) {
      client.emit('snapshot', { fixtureId, data: hash });
    }

    // Subscribe to updates
    const cb = (message: string) => {
      try {
        const parsed = JSON.parse(message);
        client.emit('update', { fixtureId, ...parsed });
        if (parsed.event === 'MATCH_FINISHED') {
          this.handleUnsubscribe(client, { fixtureId }).catch(() => null);
        }
      } catch { /* ignore */ }
    };

    await this.liveSubscription.subscribe(fixtureId, cb);
    fixtures.add(fixtureId);
    this.clientFixtures.set(client.id, fixtures);
    this.clientCallbacks.get(client.id)!.set(fixtureId, cb);

    this.resetTimeout(client);
  }

  @SubscribeMessage('unsubscribe')
  async handleUnsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { fixtureId: string },
  ) {
    const { fixtureId } = data;
    const fixtures = this.clientFixtures.get(client.id);
    const callbacks = this.clientCallbacks.get(client.id);
    if (!fixtures || !callbacks) return;

    const cb = callbacks.get(fixtureId);
    if (cb) await this.liveSubscription.unsubscribe(fixtureId, cb).catch(() => null);

    fixtures.delete(fixtureId);
    callbacks.delete(fixtureId);
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    this.resetTimeout(client);
    client.emit('pong', { ts: Date.now() });
  }

  // Délai d'inactivité remis à zéro par un abonnement ou un ping (BUG-031 : seul l'abonnement le faisait).
  private resetTimeout(client: Socket) {
    const timer = this.clientTimers.get(client.id);
    if (!timer) return;
    clearTimeout(timer);
    this.clientTimers.set(client.id, setTimeout(() => client.disconnect(true), CONNECTION_TIMEOUT_MS));
  }
}
