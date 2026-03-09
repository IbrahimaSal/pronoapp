import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/live' })
export class LiveGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(LiveGateway.name);

  handleConnection(client: Socket): void {
    this.logger.debug(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('subscribe:match')
  handleSubscribeMatch(
    @MessageBody() data: { matchId: string },
    @ConnectedSocket() client: Socket,
  ): void {
    client.join(`match:${data.matchId}`);
    this.logger.debug(`Client ${client.id} subscribed to match:${data.matchId}`);
  }

  @SubscribeMessage('subscribe:sport')
  handleSubscribeSport(
    @MessageBody() data: { sport: string },
    @ConnectedSocket() client: Socket,
  ): void {
    client.join(`sport:${data.sport}`);
    this.logger.debug(`Client ${client.id} subscribed to sport:${data.sport}`);
  }

  @SubscribeMessage('unsubscribe:match')
  handleUnsubscribeMatch(
    @MessageBody() data: { matchId: string },
    @ConnectedSocket() client: Socket,
  ): void {
    client.leave(`match:${data.matchId}`);
  }

  emitToMatch(matchId: string, event: string, data: unknown): void {
    this.server.to(`match:${matchId}`).emit(event, data);
  }

  emitToSport(sport: string, event: string, data: unknown): void {
    this.server.to(`sport:${sport}`).emit(event, data);
  }
}
