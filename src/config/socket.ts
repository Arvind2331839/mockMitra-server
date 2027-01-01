import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from './env';

const connectedUserIds = new Set<string>();

export function initSocket(httpServer: http.Server): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.corsOrigins,
      methods: ['GET', 'POST'],
    },
  });

  const broadcastLiveCount = () => {
    io.emit('liveUsersCount', connectedUserIds.size);
  };

  io.on('connection', (socket) => {
    connectedUserIds.add(socket.id);
    broadcastLiveCount();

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
