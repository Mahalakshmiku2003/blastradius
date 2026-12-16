import express from 'express';
import { registerUserRoutes } from './routes/users.js';
import { registerOrderRoutes } from './routes/orders.js';

export function createDemoApp() {
  const app = express();
  app.use(express.json());

  registerUserRoutes(app);
  registerOrderRoutes(app);

  return app;
}
