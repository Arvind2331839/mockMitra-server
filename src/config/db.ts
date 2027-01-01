import dns from 'dns';
import mongoose from 'mongoose';
import { env } from './env';

export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);
  try {
    await mongoose.connect(env.MONGO_URI);
  } catch (err) {
    const dnsErr = err as NodeJS.ErrnoException;
    if (dnsErr?.syscall === 'querySrv' && dnsErr?.code === 'ECONNREFUSED') {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
      await mongoose.connect(env.MONGO_URI);
    } else {
      throw err;
    }
  }
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  console.log('MongoDB disconnected');
}

export function isDBReady(): boolean {
  return mongoose.connection.readyState === 1;
}
