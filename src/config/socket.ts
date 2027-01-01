import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './env';

const connectedUserIds = new Set<string>();

export function initSocket(httpServer: http.Server): SocketIOServer {
  const corsOrigin = env.corsOrigins as string | string[];
  const isWildcardCors = corsOrigin === '*';

  const io = new SocketIOServer(httpServer, {
    transports: ['websocket', 'polling'],
    pingTimeout: 20000,
    pingInterval: 25000,
    cors: {
      origin: env.NODE_ENV === 'development' ? true : env.corsOrigins,
      methods: ['GET', 'POST'],
      ...(isWildcardCors ? {} : { credentials: true }),
    },
  });

  const broadcastLiveCount = () => {
    io.emit('liveUsersCount', connectedUserIds.size);
  };

  io.on('connection', (socket) => {
    connectedUserIds.add(socket.id);
    broadcastLiveCount();

    socket.on('requestLiveUsersCount', () => {
      socket.emit('liveUsersCount', connectedUserIds.size);
    });

    socket.on('disconnect', () => {
      connectedUserIds.delete(socket.id);
      broadcastLiveCount();
    });

    socket.on('error', (err) => {
      console.error(`Socket error (${socket.id}):`, err);
    });
  });

  return io;
}
