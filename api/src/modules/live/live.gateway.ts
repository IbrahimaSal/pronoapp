import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({ namespace: '/live', cors: { origin: '*' } })
export class LiveGateway {
  @WebSocketServer()
  server: Server;

  @SubscribeMessage('subscribe:match')
  handleSubscribe(
    @MessageBody() data: { matchId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(`match:${data.matchId}`);
    client.emit('subscribed', { matchId: data.matchId });
  }

  @SubscribeMessage('unsubscribe:match')
  handleUnsubscribe(
    @MessageBody() data: { matchId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(`match:${data.matchId}`);
  }

  emitScoreUpdate(
    internalId: string,
    score: {
      homeScore: string;
      awayScore: string;
      minute: string | null;
      period: string | null;
      updatedAt: string;
    },
  ) {
    this.server.to(`match:${internalId}`).emit('score.updated', score);
  }
}
