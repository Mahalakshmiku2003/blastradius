import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import healthRoutes from './routes/health.routes.js';
import scanRoutes from './routes/scan.routes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_URL,
    methods: ['GET', 'POST', 'DELETE'],
  })
);
app.use(express.json({ limit: '1mb' }));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

app.get('/', (_req, res) => {
  res.json({
    name: 'BlastRadius API',
    status: 'ok',
    docs: 'See /api/health',
  });
});

app.use('/api', healthRoutes);
app.use('/api/scans', scanRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
