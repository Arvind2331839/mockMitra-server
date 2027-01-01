import path from "node:path";
import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { swaggerSpec } from './config/swagger';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';
// import { apiRateLimiter } from './middlewares/rateLimit.middleware';
import { healthRoutes } from './modules/health/health.routes';
import { mockTestRoutes } from './modules/mockTest/mockTest.routes';
import { questionRoutes } from './modules/questions/question.routes';
import { subjectRoutes } from './modules/subjects/subject.routes';
import { topicRoutes } from './modules/topics/topic.routes';

const app = express();

// Trust proxy when deployed behind Render/Railway/Nginx
app.set('trust proxy', 1);

// Security, CORS, compression & logging
app.use(helmet({ contentSecurityPolicy: false }));

app.use(
  cors({
    origin: env.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true
  })
);
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
// app.use('/api', apiRateLimiter);

// Root info
app.get('/', (_req, res) => {
  res.json({
    success: true,
    name: 'Aptitude Quiz API',
    version: '1.0.0',
    docs: '/api-docs',
    openApiJson: '/api-docs.json',
    health: '/api/v1/health'
  });
});

// Swagger OpenAPI documentation
app.get('/api-docs.json', (_req, res) => {
  res.json(swaggerSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Versioned REST routes
app.get('/api/v1', (_req, res) => {
  res.json({
    success: true,
    version: 'v1',
    docs: '/api-docs',
    endpoints: [
      '/api/v1/health',
      '/api/v1/subjects',
      '/api/v1/topics',
      '/api/v1/questions',
      '/api/v1/mock-test/summary',
      '/api/v1/mock-test/questions',
    ],
  });
});
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/mock-test', mockTestRoutes);
app.use('/api/v1/subjects', subjectRoutes);
app.use('/api/v1/topics', topicRoutes);
app.use('/api/v1/questions', questionRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
