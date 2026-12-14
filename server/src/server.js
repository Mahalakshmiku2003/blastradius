import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import app from './app.js';

async function startServer() {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
  });
}

startServer();
