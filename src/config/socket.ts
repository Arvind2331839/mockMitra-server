import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './env';

const connectedUserIds = new Set<string>();

export function initSocket(httpServer: http.Server): SocketIOServer {
  const configuredOrigins = (Array.isArray(env.corsOrigins)
    ? env.corsOrigins
    : [env.corsOrigins]
  ).filter(Boolean);
  const isWildcardCors = configuredOrigins.includes('*');

  const io = new SocketIOServer(httpServer, {
    transports: ['polling', 'websocket'],
    pingTimeout: 20000,
    pingInterval: 25000,
    cors: {
      origin:
        env.NODE_ENV === 'development'
          ? true
          : isWildcardCors
            ? '*'
            : configuredOrigins,
      methods: ['GET', 'POST'],
      ...(isWildcardCors ? {} : { credentials: true }),
    },
  });

  console.log(
    `[Socket.IO] Initialized (env=${env.NODE_ENV}, corsOrigins=${
      isWildcardCors ? '*' : configuredOrigins.join(',')
    })`
  );

  const broadcastLiveCount = () => {
    io.emit('liveUsersCount', connectedUserIds.size);
  };

  io.on('connection', (socket) => {
    connectedUserIds.add(socket.id);
    console.log(
      `[Socket.IO] Connected: ${socket.id} | transport=${socket.conn.transport.name} | liveUsers=${connectedUserIds.size}`
    );
    broadcastLiveCount();

    socket.on('requestLiveUsersCount', () => {
      socket.emit('liveUsersCount', connectedUserIds.size);
    });

    socket.on('disconnect', (reason) => {
      connectedUserIds.delete(socket.id);
      console.log(
        `[Socket.IO] Disconnected: ${socket.id} | reason=${reason} | liveUsers=${connectedUserIds.size}`
      );
      broadcastLiveCount();
    });

    socket.on('error', (err) => {
      console.error(`[Socket.IO] Error (${socket.id}):`, err);
    });
  });

  return io;
}
