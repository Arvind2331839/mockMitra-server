import http from 'http';
import app from './app';
import { connectDB, disconnectDB } from './config/db';
import { env } from './config/env';
import { initSocket } from './config/socket';

async function bootstrap(): Promise<void> {
  await connectDB();

  const server = http.createServer(app);
  const io = initSocket(server);

  server.listen(env.PORT, () => {
    console.log(`Server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n${signal} received. Closing server gracefully...`);
    io.close();
    server.close(async () => {
      await disconnectDB().catch((err) => console.error('DB disconnect error:', err));
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
