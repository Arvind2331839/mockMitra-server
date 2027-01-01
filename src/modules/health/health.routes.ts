import { Router } from 'express';
import { isDBReady } from '../../config/db';
import { sendSuccess } from '../../utils/apiResponse';

const router = Router();

router.get('/', (_req, res) => {
  const dbConnected = isDBReady();
  sendSuccess(
    res,
    {
      status: dbConnected ? 'ok' : 'degraded',
      database: dbConnected ? 'connected' : 'disconnected',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    },
    { statusCode: dbConnected ? 200 : 503 }
  );
});

export const healthRoutes = router;
